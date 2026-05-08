import React, { useState } from "react";
import { Upload, Search, FileText, CheckCircle, XCircle, BarChart3, Users, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Candidate {
  name: string;
  skills: string[];
  yearsExp: number;
  score: number;
  reasons: string;
  missingSkills: string[];
}

export default function App() {
  const [jd, setJd] = useState("");
  const [resumesInput, setResumesInput] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [results, setResults] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleScreen = async () => {
    if (!jd || (!resumesInput && (!files || files.length === 0))) return;
    setLoading(true);
    setError(null);
    setResults([]);
    
    try {
      let response;
      if (files && files.length > 0) {
        const formData = new FormData();
        formData.append("jd", jd);
        Array.from(files).forEach((file: File) => {
          formData.append("resumes", file);
        });

        response = await fetch("/api/screen-files", {
          method: "POST",
          body: formData,
        });
      } else {
        const resumes = resumesInput.split("---").map(r => r.trim()).filter(Boolean);
        response = await fetch("/api/screen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jd, resumes }),
        });
      }

      const data = await response.json().catch(() => ({}));
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to connect to AI Agent");
      }
      
      setResults(data);
    } catch (error: any) {
      console.error("Screening failed", error);
      setError(error.message || "An unexpected error occurred during screening.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFiles(e.target.files);
      setResumesInput(""); // Clear text input if files are selected
    }
  };

  const loadSample = () => {
    setJd("Senior Frontend Developer with 5+ years experience in React, TypeScript, and Tailwind. Must have experience with unit testing and CI/CD.");
    setResumesInput(
`John Doe
Full Stack Dev
7 years exp
React, TS, Tailwind, Jest, Docker.
Worked at Tech Corp for 4 years.
---
Jane Smith
Junior Web Dev
1 year exp
HTML, CSS, JavaScript, basic React.
Looking for growth.
---
Bob Builder
DevOps Engineer
10 years exp
AWS, Kubernetes, Terraform.
Strong background in backend but zero React.`
    );
  };

  const loadDemoResults = () => {
    setResults([
      {
        name: "Alex Rivera",
        skills: ["React", "TypeScript", "Node.js", "GraphQL", "Tailwind CSS"],
        yearsExp: 6,
        score: 94,
        reasons: "Exceptional match with 6 years of direct React/TS experience and deep knowledge of senior-level patterns.",
        missingSkills: ["Kubernetes"]
      },
      {
        name: "Samantha Chen",
        skills: ["React", "Next.js", "Redux", "Jest", "CSS Modules"],
        yearsExp: 4,
        score: 78,
        reasons: "Strong technical background in core React ecosystem; slightly under the preferred 5-year seniority tier.",
        missingSkills: ["TypeScript", "CI/CD"]
      },
      {
        name: "Michael Scott",
        skills: ["Management", "Sales", "Basic HTML", "Project Management"],
        yearsExp: 15,
        score: 12,
        reasons: "Profile focuses on management and sales; lacks all required technical frameworks for this frontend role.",
        missingSkills: ["React", "TypeScript", "Tailwind", "Unit Testing"]
      }
    ]);
  };

  const downloadCSV = () => {
    if (results.length === 0) return;
    
    const headers = ["Name", "Score", "Years Exp", "Skills", "Reasons", "Missing Skills"];
    const csvContent = [
      headers.join(","),
      ...results.map(r => [
        `"${r.name}"`,
        r.score,
        r.yearsExp,
        `"${r.skills.join(", ")}"`,
        `"${r.reasons.replace(/"/g, '""')}"`,
        `"${r.missingSkills.join(", ")}"`
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Screening_Report_${new Date().toLocaleDateString()}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getErrorMessage = (err: string) => {
    switch (err) {
      case "PDF_PARSER_NOT_FOUND":
        return "The PDF processing module failed to initialize. Please contact support.";
      case "MISSING_API_KEY":
        return "Gemini API Key is missing. Please add it to your project secrets in AI Studio (Settings > Secrets) to enable AI processing.";
      case "INVALID_API_KEY":
        return "Your Gemini API Key appears to be invalid or has expired.";
      case "AI_INVALID_JSON":
        return "The AI agent returned an unreadable response. Please try again.";
      case "AI_NO_JSON_FOUND":
        return "The AI agent failed to analyze these resumes. Try reducing the number of candidates.";
      default:
        if (err.startsWith("FILE_CORRUPT")) {
          const fileName = err.split(": ")[1];
          return `Could not read file: ${fileName}. It might be corrupted or in an unsupported format.`;
        }
        return err;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Search className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">TalentScan AI</h1>
          </div>
          <button 
            onClick={loadSample}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 underline-offset-4 hover:underline"
          >
            Load Sample Data
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Input Panel */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Job Requirements
            </h2>
            <textarea
              className="w-full h-32 p-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
              placeholder="Paste Job Description here..."
              value={jd}
              onChange={(e) => setJd(e.target.value)}
            />
          </section>

          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Candidate Resumes
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">
                  Option 1: Upload Documents (PDF, DOCX, TXT)
                </label>
                <div className="relative group">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className={cn(
                    "border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center transition-all",
                    files && files.length > 0 ? "border-indigo-500 bg-indigo-50" : "border-slate-200 group-hover:border-indigo-300"
                  )}>
                    <Upload className={cn("w-6 h-6 mb-2", files && files.length > 0 ? "text-indigo-600" : "text-slate-300")} />
                    <span className="text-xs font-medium text-slate-600 text-center">
                      {files && files.length > 0 ? `${files.length} files selected` : "Click or drag files"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative flex items-center gap-2">
                <div className="h-px bg-slate-100 flex-1"></div>
                <span className="text-[10px] font-bold text-slate-300 uppercase">OR</span>
                <div className="h-px bg-slate-100 flex-1"></div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">
                  Option 2: Paste Raw Text
                </label>
                <textarea
                  className="w-full h-32 p-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
                  placeholder="Paste Resume text here... Use '---' to separate candidates"
                  value={resumesInput}
                  onChange={(e) => {
                    setResumesInput(e.target.value);
                    setFiles(null); // Clear files if text is pasted
                  }}
                />
              </div>
            </div>

            <button
              onClick={handleScreen}
              disabled={loading || !jd || (!resumesInput && (!files || files.length === 0))}
              className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BarChart3 className="w-4 h-4" />}
              {loading ? "Analyzing..." : "Start AI Screening"}
            </button>
          </section>
        </div>

        {/* Right: Results Dashboard */}
        <div className="lg:col-span-8 flex flex-col gap-6 text-left">
          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-rose-50 border border-rose-200 p-6 rounded-2xl flex items-start gap-4 text-rose-700 shadow-sm shadow-rose-100"
            >
              <div className="bg-rose-100 p-2 rounded-xl">
                <XCircle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-sm uppercase tracking-wider mb-1">Screening Failed</h3>
                <p className="text-sm font-medium leading-relaxed mb-4">{getErrorMessage(error)}</p>
                {error === "MISSING_API_KEY" && (
                  <div className="flex gap-3">
                    <button 
                      onClick={loadDemoResults}
                      className="text-xs font-bold bg-white text-rose-700 px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-100 transition-colors"
                    >
                      Show Demo Output Anyway
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {results.length > 0 ? (
            <div className="space-y-6">
              {/* Summary Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Total Screened</span>
                  <div className="text-2xl font-black text-slate-900">{results.length}</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Top Score</span>
                  <div className="text-2xl font-black text-emerald-500">{Math.max(...results.map(r => r.score))}%</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Avg. Match</span>
                  <div className="text-2xl font-black text-indigo-500">
                    {Math.round(results.reduce((acc, r) => acc + r.score, 0) / results.length)}%
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="bg-slate-100 p-2 rounded-lg text-slate-600">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Ranked Talent List</h3>
                    <p className="text-xs text-slate-500">Sorted by AI Match Consensus</p>
                  </div>
                </div>
                <button 
                  onClick={downloadCSV}
                  className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Download Report
                </button>
              </div>

              <AnimatePresence>
                <div className="grid grid-cols-1 gap-4 text-left">
                  {results.sort((a,b) => b.score - a.score).map((candidate, idx) => (
                    <motion.div
                      key={candidate.name + idx}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-indigo-200 transition-all hover:shadow-md group"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <div className="flex items-center gap-3">
                            <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{candidate.name}</h3>
                            {candidate.score >= 70 ? (
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase rounded-full">Strong Fit</span>
                            ) : candidate.score >= 40 ? (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-black uppercase rounded-full">Potential</span>
                            ) : (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[10px] font-black uppercase rounded-full">Low Match</span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 mt-3">
                            {candidate.skills.slice(0, 6).map(skill => (
                              <span key={skill} className="px-2 py-1 bg-slate-100 text-slate-500 text-[9px] font-black rounded tracking-tight uppercase">
                                {skill}
                              </span>
                            ))}
                            {candidate.skills.length > 6 && <span className="text-[10px] text-slate-400 font-medium">+{candidate.skills.length - 6} more</span>}
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <div className={cn(
                            "text-3xl font-black",
                            candidate.score >= 80 ? "text-emerald-500" : 
                            candidate.score >= 50 ? "text-amber-500" : "text-rose-500"
                          )}>
                            {candidate.score}%
                          </div>
                          <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">Match Rating</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm mt-4 pt-6 border-t border-slate-50">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-2">AI Summary</span>
                          <p className="text-slate-600 leading-relaxed font-medium">"{candidate.reasons}"</p>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest block mb-2">Relevant Tenure</span>
                            <div className="flex items-center gap-2">
                              <div className={cn(
                                "w-2 h-2 rounded-full",
                                candidate.yearsExp >= 5 ? "bg-emerald-500" : "bg-amber-400"
                              )} />
                              <span className="font-bold text-slate-700 text-base">{candidate.yearsExp} Years</span>
                            </div>
                          </div>
                          
                          {candidate.missingSkills.length > 0 && (
                            <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100">
                              <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                <XCircle className="w-3.5 h-3.5" /> Requirement Gaps
                              </h4>
                              <div className="flex flex-wrap gap-1.5">
                                {candidate.missingSkills.map(skill => (
                                    <span key={skill} className="text-rose-700 text-[10px] font-bold px-1.5 py-0.5 bg-rose-100/50 rounded lowercase">
                                        {skill}
                                    </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </AnimatePresence>
            </div>
          ) : (
            <div className="h-full min-h-[500px] bg-white border border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 p-12 text-center shadow-sm">
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="bg-indigo-50 p-6 rounded-3xl mb-6"
              >
                <BarChart3 className="w-12 h-12 text-indigo-600" />
              </motion.div>
              <h3 className="text-xl font-bold text-slate-900 mb-3 tracking-tight">Ready for analysis</h3>
              <p className="max-w-xs text-sm leading-relaxed text-slate-500 mb-8">
                Provide a job description and candidate resumes to see real-time AI ranking and detailed candidate fit reports.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={loadSample}
                  className="px-6 py-2.5 rounded-xl border-2 border-slate-100 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors"
                >
                  Load Inputs
                </button>
                <button 
                  onClick={loadDemoResults}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-colors"
                >
                  See Demo Output
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
