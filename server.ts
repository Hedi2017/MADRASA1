import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

function getAi(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parsing for JSON
  app.use(express.json({ limit: '25mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // AI-Powered Excel analysis & data extraction
  app.post('/api/ai/parse-excel', async (req: Request, res: Response) => {
    try {
      const {
        targetRubric = 'auto',
        headers = [],
        rows = [],
        language = 'fr',
      } = req.body;

      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Aucune ligne de données fournie pour analyse.',
        });
      }

      const ai = getAi();
      if (!ai) {
        return res.status(503).json({
          success: false,
          error: 'GEMINI_API_KEY non configuré.',
          fallbackAllowed: true,
        });
      }

      // Limit sample size sent to Gemini to keep response fast and accurate
      const sampleRows = rows.slice(0, 50);

      const prompt = `Tu es le moteur d'intelligence artificielle de Madrasa Manager (Système de gestion scolaire).
Ta mission est d'analyser ce tableau Excel/CSV, de détecter automatiquement les données même si les en-têtes sont en Français, Arabe, Italien ou abrégés, et d'extraire méticuleusement TOUS LES DÉTAILS :
- Noms et Prénoms (séparer distinctement firstName et lastName, composer fullName)
- Classes (ex: 6ème A, 6ème B, CM2, 4ème Année)
- Matricule / Code identifiant
- Tuteur / Parent (nom, téléphone, email, relation)
- PAIEMENTS & FINANCES : Extraire scrupuleusement tous les détails financiers si présents : montant payé (amount en nombre), devise (currency, défaut €), statut (PAID, PARTIAL, UNPAID, PENDING), mode de règlement (Espèces, Virement, Chèque, Carte), date de paiement, catégorie (Scolarité, Inscription, Cantine, Transport), libellé/description.
- ACADÉMIQUE : Moyenne générale (/20), notes par matière.
- ENSEIGNANTS : Nom complet, matière principale, classes assignées (liste), email, téléphone.
- RUBRIQUE CIBLE DEMANDÉE PAR L'UTILISATEUR : "${targetRubric}".

En-têtes détectés :
${JSON.stringify(headers)}

Données des lignes (échantillon complet) :
${JSON.stringify(sampleRows, null, 2)}

Langue d'affichage demandée pour le résumé : ${language} (fr: français, ar: arabe, it: italien).

RÈGLES CRITIQUES :
1. Pour chaque élève, assure-toi de séparer proprement le prénom ('firstName') et le nom de famille ('lastName'). Si un paiement est présent dans la ligne (frais, montant, scolarité, payé), remplis l'objet 'paymentDetails' avec hasPayment=true, amount, currency, status, paymentMethod, category, description.
2. Formate les numéros de téléphone et dates proprement.
3. Génère un résumé chaleureux et professionnel en 1-2 phrases résumant le nombre d'éléments, la présence de paiements, et les détails normalisés.
4. Établis un indice de confiance (0 à 100) basé sur la clarté des colonnes trouvées.
5. Liste les champs clés normalisés détectés (ex: ["Nom & Prénom", "Classe", "Paiement Scolarité (€150)", "Téléphone Tuteur"]).`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedRubric: {
                type: Type.STRING,
                description: "Rubrique détectée: 'students', 'teachers', 'finance', 'exams', ou 'attendance'",
              },
              aiSummary: {
                type: Type.STRING,
                description: 'Résumé explicatif de l extraction IA dans la langue demandée',
              },
              confidenceScore: {
                type: Type.NUMBER,
                description: 'Score de confiance de 0 à 100',
              },
              detectedFields: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Liste des colonnes et concepts reconnus',
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    // Identité
                    firstName: { type: Type.STRING },
                    lastName: { type: Type.STRING },
                    fullName: { type: Type.STRING },
                    matricule: { type: Type.STRING },
                    classGroup: { type: Type.STRING },
                    birthDate: { type: Type.STRING },
                    // Parents
                    parentName: { type: Type.STRING },
                    parentPhone: { type: Type.STRING },
                    parentEmail: { type: Type.STRING },
                    // Enseignants
                    subject: { type: Type.STRING },
                    classGroups: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    email: { type: Type.STRING },
                    phone: { type: Type.STRING },
                    // Paiements & Finances
                    paymentDetails: {
                      type: Type.OBJECT,
                      properties: {
                        hasPayment: { type: Type.BOOLEAN },
                        amount: { type: Type.NUMBER },
                        currency: { type: Type.STRING },
                        paymentStatus: { type: Type.STRING },
                        paymentMethod: { type: Type.STRING },
                        paymentDate: { type: Type.STRING },
                        category: { type: Type.STRING },
                        description: { type: Type.STRING },
                      },
                    },
                    // Académique
                    gradeAverage: { type: Type.NUMBER },
                    remarks: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['detectedRubric', 'aiSummary', 'confidenceScore', 'detectedFields', 'items'],
          },
        },
      });

      const responseText = response.text || '{}';
      const parsedData = JSON.parse(responseText);

      return res.json({
        success: true,
        source: 'gemini-3.8-flash',
        data: parsedData,
      });
    } catch (error: any) {
      console.error('Erreur Gemini parse-excel:', error);
      return res.status(500).json({
        success: false,
        error: error?.message || 'Erreur lors du traitement IA.',
        fallbackAllowed: true,
      });
    }
  });

  // Vite middleware in dev or static files in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
