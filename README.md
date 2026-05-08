# Automated Resume Screening Tool (AI-Powered)
**Created by D.karthik**

## 1. Project Overview
This industry-grade tool automates the initial screening of candidate resumes against specific job requirements. By leveraging Large Language Models (Gemini AI), it performs deep semantic analysis rather than just keyword counting.

## 2. Key Features
- **Multi-Format Support:** Now supports physical file uploads including **PDF**, **DOCX**, and **TXT** files.
- **AI-Powered Parsing:** Automatically extracts skills, experience, and education from unstructured text or uploaded documents.
- **Semantic Scoring:** Scores candidates (0-100%) based on how well their profile fits the Job Description.
- **Bias Reduction:** Focuses strictly on skills and experience, generating objective "Expert Reasons" for every score.
- **Ranked Dashboard:** Responsive UI that highlights top talent and flags missing critical skills.

## 3. Tech Stack
- **Frontend:** React 19, Vite, Tailwind CSS, Lucide Icons, Motion (Animations).
- **Backend:** Node.js, Express, Google Gemini AI.
- **Architecture:** Client-Server model with AI-orchestration.

## 4. How to Run
1. Ensure your `GEMINI_API_KEY` is set in your environment variables or secrets. **Never share your API key or commit it to version control.**
2. The server runs on port 3000.
3. Click "Load Sample Data" in the top right to populate the UI.
4. Click "Run Screening Agent" to trigger the AI analysis.

## 5. Learning Outcomes / Proof of Work
- **NLP Integration:** Demonstrated ability to integrate LLMs into production workflows.
- **Full-Stack Development:** Built a coordinated React + Node application.
- **UI/UX Craftsmanship:** Focused on information density and feedback (loaders, scores, iconography).
- **Problem Solving:** Solved the "manual screening bottleneck" in HR Tech.

---

### Interview Preparation

**Q1: Explain your project.**
**A:** I built an Automated Resume Screener that uses Generative AI to analyze resumes. Unlike traditional ATS systems that look for exact keyword matches, my tool understands the *context* of a candidate's experience. It parses resumes, extracts structured data, matches them against a job description, and provides a ranked list with score explanations.

**Q2: Why use Gemini AI instead of just Regex/Keywords?**
**A:** Keywords are easily "gamed" by candidates (keyword stuffing). AI understands synonyms. For example, if a JD asks for "Frontend" and a resume says "Client-side engineer," AI knows they are related. This makes the screening process more accurate and fair.

**Q3: How do you handle bias in the screening?**
**A:** The prompt engineering for the AI is designed to focus strictly on technical skills and years of experience. By isolating these metrics and providing a "Reasoning" field, the recruiter can see exactly *why* a candidate was scored a certain way, which increases transparency.
