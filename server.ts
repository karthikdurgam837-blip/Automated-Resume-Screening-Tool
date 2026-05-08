import express, { Request } from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import multer from "multer";
import mammoth from "mammoth";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
let pdfParser: any;
try {
  const mod = require("pdf-parse");
  pdfParser = typeof mod === "function" ? mod : mod.default;
  if (typeof pdfParser !== "function" && mod.pdf) pdfParser = mod.pdf; // Some versions use .pdf
} catch (e) {
  console.error("Failed to initialize pdf-parse:", e);
}

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Setup Multer for file uploads
const upload = multer({ storage: multer.memoryStorage() });

// Initialize Gemini
// Lazy initialization to avoid crash if key is missing
const getAIModel = () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
    throw new Error("MISSING_API_KEY");
  }
  const genAI = new GoogleGenerativeAI(key);
  return genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
};

async function analyzeResumes(jd: string, resumes: string[]) {
  const model = getAIModel();

  const prompt = `
    You are an expert HR Technical Recruiter.
    Job Description:
    ${jd}

    Candidate Resumes:
    ${resumes.map((r, i) => `Candidate ${i + 1}:\n${r}`).join("\n\n")}

    For each candidate, provide:
    1. Candidate Name (best guess from text)
    2. Extracted Skills (list of strings)
    3. Years of relevant experience (number)
    4. Match Score (0 to 100 based on the Job Description)
    5. Reasons for score (brief 1-sentence explanation)
    6. Missing critical skills (list of strings)

    Return ONLY a valid JSON array of objects. No preamble text. 
    Keys: "name", "skills", "yearsExp", "score", "reasons", "missingSkills".
  `;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    const startIdx = responseText.indexOf("[");
    const endIdx = responseText.lastIndexOf("]");
    
    if (startIdx !== -1 && endIdx !== -1) {
      const jsonStr = responseText.substring(startIdx, endIdx + 1);
      try {
        return JSON.parse(jsonStr);
      } catch (e) {
        console.error("JSON Parse Error:", jsonStr);
        throw new Error("AI_INVALID_JSON");
      }
    }
    
    throw new Error("AI_NO_JSON_FOUND");
  } catch (err: any) {
    if (err.message?.includes("API_KEY_INVALID") || err.message?.includes("403") || err.message?.includes("API_KEY")) {
      throw new Error("INVALID_API_KEY");
    }
    throw err;
  }
}

app.post("/api/screen", async (req, res) => {
  const { jd, resumes } = req.body;

  if (!jd || !resumes || !Array.isArray(resumes)) {
    return res.status(400).json({ error: "Job description and resumes array are required." });
  }

  try {
    const results = await analyzeResumes(jd, resumes);
    res.json(results);
  } catch (error: any) {
    console.error("Screening Error:", error.message);
    res.status(500).json({ 
      error: error.message, 
      details: "The AI agent failed to process the request." 
    });
  }
});

app.post("/api/screen-files", upload.array("resumes"), async (req: Request, res) => {
  const { jd } = req.body;
  const files = req.files as Express.Multer.File[];

  if (!jd || !files || files.length === 0) {
    return res.status(400).json({ error: "Job description and resume files are required." });
  }

  try {
    const extractedTexts = await Promise.all(
      files.map(async (file) => {
        try {
          let text = "";
          const mime = file.mimetype;
          
          try {
            if (mime === "application/pdf") {
              if (typeof pdfParser === "function") {
                const data = await pdfParser(file.buffer);
                text = data.text;
              } else {
                throw new Error("PDF_PARSER_NOT_A_FUNCTION");
              }
            } else if (
              mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
              file.originalname.endsWith(".docx")
            ) {
              const data = await mammoth.extractRawText({ buffer: file.buffer });
              text = data.value;
            } else {
              // Standard text/markdown fallback
              text = file.buffer.toString("utf-8").replace(/\0/g, "");
            }
          } catch (err: any) {
            console.warn(`Primary parser failed for ${file.originalname} (${mime}), attempting raw extraction:`, err.message);
            // Bulletproof fallback: Extract any printable characters from the binary
            // This allows reading text from corrupted PDFs or unknown file types
            text = file.buffer.toString("utf-8")
              .replace(/[^\x20-\x7E\n\r\t]/g, " ") // Replace non-printable characters with spaces
              .replace(/\s+/g, " ") // Collapse whitespace
              .trim();
          }

          if (!text || text.length < 50) { // Increased threshold to ensure we got meaningful text
             throw new Error("EMPTY_FILE");
          }
          return text;
        } catch (e: any) {
          console.error(`Final processing error for ${file.originalname}:`, e.message);
          if (e.message === "EMPTY_FILE") {
            throw new Error(`FILE_CORRUPT: ${file.originalname} is empty or unreadable text content`);
          }
          throw new Error(`FILE_CORRUPT: ${file.originalname}`);
        }
      })
    );

    const results = await analyzeResumes(jd, extractedTexts);
    res.json(results);
  } catch (error: any) {
    console.error("File Processing Error:", error.message);
    res.status(500).json({ 
      error: error.message,
      details: error.message.startsWith("FILE_CORRUPT") ? "One or more files could not be read." : "AI analysis failed."
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
