
import React, { useState, useRef, useEffect } from 'react';
import { TestFocus, GeneratedContent } from './types';
import { SYSTEM_PROMPT, DUMMY_SAMPLES } from './constants';
import { generateWithGemini } from './services/geminiService';
import * as XLSX from 'xlsx';

const SimpleMarkdown = ({ content }: { content: string }) => {
  const html = content
    .replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold mt-4">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-6 border-b pb-1">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-black mt-8">$1</h1>')
    .replace(/^\* (.*$)/gim, '<li class="ml-4">$1</li>')
    .replace(/^- (.*$)/gim, '<li class="ml-4">$1</li>')
    .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*)\*/gim, '<em>$1</em>')
    .replace(/```(\w+)?\n([\s\S]*?)```/gm, '<pre class="bg-slate-900 text-slate-100 p-4 rounded-lg my-4 overflow-x-auto text-sm"><code>$2</code></pre>')
    .replace(/\|(.+)\|/g, (match) => {
      if (match.includes('---')) return '';
      const cells = match.split('|').filter(c => c.trim().length > 0 || match.indexOf(c) > 0 && match.indexOf(c) < match.length - 1);
      return `<tr class="border-b border-slate-200">${cells.map(c => `<td class="p-2 border-r border-slate-100">${c.trim()}</td>`).join('')}</tr>`;
    })
    .replace(/\n/g, '<br />');

  return <div className="markdown-body leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />;
};

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [excelData, setExcelData] = useState<string>('');
  const [focus, setFocus] = useState<TestFocus>(TestFocus.MANUAL);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [output, setOutput] = useState<GeneratedContent | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  // Simulation of architectural analysis progress
  useEffect(() => {
    let interval: any;
    if (loading) {
      setProgressPercent(0);
      interval = setInterval(() => {
        setProgressPercent(prev => {
          if (prev >= 95) return prev; // Stop at 95 until actual completion
          const increment = Math.random() * 10;
          return Math.min(prev + increment, 95);
        });
      }, 800);
    } else {
      setProgressPercent(100);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setImage(file);
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_csv(ws);
        setExcelData(data);
      };
      reader.readAsBinaryString(file);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleGenerate = async () => {
    if (!inputText && !image && !excelData) {
      alert("Please provide requirements text, an image, or an Excel file.");
      return;
    }

    setLoading(true);
    setStatusMessage("Initializing Architectural Analysis...");
    setOutput(null);
    
    try {
      let imagePart;
      if (image) {
        setStatusMessage("Parsing Visual Artifacts...");
        const base64 = await fileToBase64(image);
        imagePart = {
          data: base64,
          mimeType: image.type
        };
      }

      setStatusMessage("Consulting Senior Architect persona...");
      const userPrompt = `
        FOCUS AREA: ${focus}
        USER REQUIREMENT/TEXT: ${inputText || "No specific text provided"}
        EXCEL DATA EXTRACT: ${excelData || "No excel data provided"}
        
        Please provide an EXHAUSTIVE response. Read the scenario and give me answers in ALL POSSIBLE WAYS (Manual, API, Automation, Edge Cases, Negative Scenarios).
      `;

      // Update status periodically during the long API call
      const statusUpdates = [
        "Analyzing Kafka topics and data flow...",
        "Identifying Kubernetes deployment impact...",
        "Mapping E2E journey via OpenCloud components...",
        "Structuring qTest compatible test cases...",
        "Writing Appium and Rest-Assured snippets...",
        "Finalizing exhaustive report..."
      ];
      
      let statusIdx = 0;
      const statusInterval = setInterval(() => {
        if (statusIdx < statusUpdates.length) {
          setStatusMessage(statusUpdates[statusIdx]);
          statusIdx++;
        }
      }, 2500);

      const result = await generateWithGemini(userPrompt, SYSTEM_PROMPT, imagePart);
      clearInterval(statusInterval);
      
      setOutput({ raw: result, isDummy: false });
    } catch (err: any) {
      console.error(err);
      alert(`Error: ${err.message}`);
    } finally {
      setLoading(false);
      setStatusMessage("");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-slate-900 text-white py-6 px-6 shadow-2xl border-b-4 border-purple-600">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center shadow-lg">
              <i className="fas fa-robot text-2xl"></i>
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight uppercase">rkS assistant</h1>
              <p className="text-purple-400 text-xs font-bold tracking-widest">ADVANCED TELECOM QA ARCHITECT</p>
            </div>
          </div>
          <div className="hidden md:flex gap-6 text-sm font-semibold text-slate-400">
            <span className="hover:text-white transition-colors cursor-default">EXHAUSTIVE ANALYSIS</span>
            <span className="hover:text-white transition-colors cursor-default">TELECOM BSS/OSS</span>
            <span className="hover:text-white transition-colors cursor-default">AUTOMATION FIRST</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Input Panel */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6">
            <h2 className="text-xl font-black mb-6 flex items-center gap-3 text-slate-800">
              <i className="fas fa-terminal text-purple-600"></i>
              INPUT CENTER
            </h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-tighter">Requirements / Story</label>
                <textarea
                  className="w-full h-40 p-4 rounded-xl border-2 border-slate-100 focus:border-purple-500 transition-all outline-none text-sm bg-slate-50 placeholder:text-slate-300"
                  placeholder="Paste your requirement or user story here..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed transition-all ${image ? 'border-purple-600 bg-purple-50' : 'border-slate-200 hover:border-purple-400'}`}
                >
                  <i className={`fas ${image ? 'fa-check-circle text-purple-600' : 'fa-image text-slate-400'} text-xl mb-2`}></i>
                  <span className="text-[10px] font-bold uppercase">{image ? 'Image Set' : 'Add Image'}</span>
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                </button>

                <button 
                  onClick={() => excelInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed transition-all ${excelData ? 'border-green-600 bg-green-50' : 'border-slate-200 hover:border-green-400'}`}
                >
                  <i className={`fas ${excelData ? 'fa-file-excel text-green-600' : 'fa-file-csv text-slate-400'} text-xl mb-2`}></i>
                  <span className="text-[10px] font-bold uppercase">{excelData ? 'Excel Parsed' : 'Add Excel'}</span>
                  <input type="file" ref={excelInputRef} className="hidden" accept=".xlsx, .xls, .csv" onChange={handleExcelUpload} />
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-tighter">Master Focus</label>
                <select 
                  className="w-full p-4 rounded-xl border-2 border-slate-100 bg-slate-50 text-sm font-bold outline-none focus:border-purple-500 cursor-pointer"
                  value={focus}
                  onChange={(e) => setFocus(e.target.value as TestFocus)}
                >
                  {Object.values(TestFocus).map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleGenerate}
                disabled={loading}
                className={`w-full py-5 rounded-2xl font-black text-white shadow-xl transition-all flex items-center justify-center gap-3 uppercase tracking-widest
                  ${loading ? 'bg-slate-400 cursor-wait' : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:scale-[1.02] active:scale-95'}`}
              >
                {loading ? (
                  <><i className="fas fa-sync fa-spin"></i><span>Analyzing...</span></>
                ) : (
                  <><i className="fas fa-bolt"></i><span>Generate Everything</span></>
                )}
              </button>
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl">
            <h3 className="text-xs font-black text-purple-400 mb-3 tracking-widest uppercase">System Status</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-400">ENGINE</span>
                <span className="font-bold text-green-400">GEMINI 3 FLASH</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-400">PERSONA</span>
                <span className="font-bold">rkS Senior Architect</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-400">DEPTH</span>
                <span className="font-bold text-purple-400">MAXIMUM</span>
              </div>
            </div>
          </div>
        </section>

        {/* Output Panel */}
        <section className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col min-h-[600px] overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <i className="fas fa-file-code text-purple-600"></i>
                <h2 className="text-sm font-black text-slate-700 uppercase tracking-widest">Architect's Report</h2>
              </div>
              {output && (
                <button 
                  onClick={() => {
                    copyToClipboard(output.raw);
                    alert("Copied Full Report!");
                  }}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg text-xs font-black hover:bg-purple-700 transition-all flex items-center gap-2"
                >
                  <i className="fas fa-copy"></i> COPY ALL
                </button>
              )}
            </div>

            <div className="p-8 flex-1 overflow-y-auto bg-white custom-scrollbar">
              {!output && !loading && (
                <div className="h-full flex flex-col items-center justify-center text-slate-300 text-center opacity-40">
                  <i className="fas fa-shield-alt text-8xl mb-6"></i>
                  <p className="text-2xl font-black uppercase tracking-tighter mb-2">rkS assistant is standby</p>
                  <p className="text-sm max-w-xs mx-auto font-medium">Upload requirements or screenshots for a comprehensive QA deep-dive.</p>
                </div>
              )}

              {loading && (
                <div className="h-full flex flex-col items-center justify-center space-y-8">
                  {/* Progress Ring and Brain Icon */}
                  <div className="relative">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="58"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        className="text-slate-100"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="58"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={364.4}
                        strokeDashoffset={364.4 - (364.4 * progressPercent) / 100}
                        className="text-purple-600 transition-all duration-500 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <i className="fas fa-brain text-purple-600 animate-pulse text-4xl"></i>
                    </div>
                  </div>

                  <div className="text-center max-w-md w-full">
                    <p className="text-slate-900 font-black uppercase tracking-widest text-lg mb-2">{statusMessage}</p>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-4">
                      <div 
                        className="h-full bg-gradient-to-r from-purple-600 to-blue-600 transition-all duration-500"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-black uppercase">
                      <span>Analyzing Scenarios</span>
                      <span>Generating Report</span>
                    </div>
                    <p className="text-slate-400 text-xs mt-6 font-bold italic">
                      "Exhaustive test planning in progress. Mapping Kafka events and K8s container health checks for this requirement."
                    </p>
                  </div>
                </div>
              )}

              {output && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                  <SimpleMarkdown content={output.raw} />
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-8 bg-slate-950 text-slate-500 text-center border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-black uppercase tracking-widest">© 2025 rkS assistant — Senior QA Intelligence</p>
          <div className="flex gap-4">
            <i className="fab fa-github text-lg hover:text-white cursor-pointer"></i>
            <i className="fab fa-linkedin text-lg hover:text-white cursor-pointer"></i>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
