/**
 * Netlify Function sécurisée — Proxy vers l'API Gemini
 * Fichier à placer exactement à : netlify/functions/gemini.js
 *
 * Variable d'environnement à configurer sur Netlify :
 *   GEMINI_API_KEY = ta clé API gratuite Google AI Studio
 */

const GEMINI_MODEL = "gemini-3-flash-preview";

exports.handler = async function (event) {
    // En-têtes CORS standard
    const headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS"
    };

    // Réponse au pré-vol CORS
    if (event.httpMethod === "OPTIONS") {
        return { statusCode: 204, headers, body: "" };
    }

    if (event.httpMethod !== "POST") {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: "Méthode non autorisée. Utilisez POST." })
        };
    }

    // Récupération sécurisée de la clé côté serveur (jamais exposée au navigateur)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: "Variable d'environnement GEMINI_API_KEY manquante sur Netlify."
            })
        };
    }

    try {
        const body = JSON.parse(event.body || "{}");

        if (!body.contents || !Array.isArray(body.contents)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: "Payload invalide : 'contents' requis." })
            };
        }

        const payload = {
            contents: body.contents,
            generationConfig: body.generationConfig || {
                responseMimeType: "application/json"
            }
        };

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            return {
                statusCode: response.status,
                headers,
                body: JSON.stringify({
                    error: data?.error?.message || "Erreur renvoyée par l'API Gemini."
                })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(data)
        };
    } catch (err) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: err.message || "Erreur interne de la fonction Netlify."
            })
        };
    }
};
