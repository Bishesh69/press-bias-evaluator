import React, { useState } from 'react';
import { AlertCircle, Upload, Link, FileText, BarChart3, TrendingUp, Info } from 'lucide-react';
import BiasVisualization from './BiasVisualization';

interface AnalysisResults {
  overallScore: number;
  confidenceLevel: number;
  severity: string;
  breakdown: {
    sentiment: {
      score: number;
      details: Record<string, unknown>;
      recommendations: string[];
    };
    omission: {
      score: number;
      details: Record<string, unknown>;
      recommendations: string[];
    };
    source: {
      score: number;
      details: Record<string, unknown>;
      recommendations: string[];
    };
    framing: {
      score: number;
      details: Record<string, unknown>;
      recommendations: string[];
    };
    language: {
      score: number;
      details: Record<string, unknown>;
      recommendations: string[];
    };
  };
}

const BiasAnalyzer: React.FC = () => {
  

  interface RequestBody {
    title: string;
    company: string;
    industry: string;
    content: string;
    advancedAnalysis: boolean;
    detailedReport: boolean;
  }

  const [inputMethod, setInputMethod] = useState<'text' | 'url' | 'file'>('text');
  const [content, setContent] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [industry, setIndustry] = useState('general');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<AnalysisResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [advancedAnalysis, setAdvancedAnalysis] = useState(false);
  const [detailedReport, setDetailedReport] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = (event) => {
        setContent(event.target?.result as string || '');
      };
      reader.readAsText(selectedFile);
    }
  };

  const handleAnalyze = async () => {
    setError(null);
    setResults(null);
    setProgress(0);

    if (!title || !company) {
      setError('Please fill in all required fields (Title and Company)');
      return;
    }

    if (!content && inputMethod !== 'file') {
      setError('Please provide content for analysis');
      return;
    }

    setIsAnalyzing(true);

    try {
      let requestBody: RequestBody | FormData = {
        title,
        company,
        industry,
        content: inputMethod === 'url' ? sourceUrl : content,
        advancedAnalysis,
        detailedReport,
      };

      if (inputMethod === 'file') {
        const formData = new FormData();
        formData.append('title', title);
        formData.append('company', company);
        formData.append('industry', industry);
        formData.append('file', file!);
        requestBody = formData;
      }

      const response = await fetch('http://localhost:3001/api/analysis/create', {
        method: 'POST',
        headers: inputMethod === 'file' ? {} : { 'Content-Type': 'application/json' },
        body: inputMethod === 'file' ? (requestBody as FormData) : JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Analysis failed');
      }

      pollForResults(data.analysisId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setIsAnalyzing(false);
    }
  };

  const pollForResults = async (id: string) => {
    const maxAttempts = 60;
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/analysis/${id}/status`);
        const data = await response.json();

        if (data.success) {
          setProgress(data.progress);

          if (data.status === 'completed') {
            const resultsResponse = await fetch(`http://localhost:3001/api/analysis/${id}/results`);
            const resultsData = await resultsResponse.json();
            
            if (resultsData.success) {
              setResults(resultsData.results);
              setIsAnalyzing(false);
              return;
            }
          } else if (data.status === 'failed') {
            throw new Error(data.error || 'Analysis failed');
          }
        }

        attempts++;
        if (attempts >= maxAttempts) {
          throw new Error('Analysis timeout - please try again');
        }

        setTimeout(poll, 5000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        setIsAnalyzing(false);
      }
    };

    poll();
  };

  

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-6xl mx-auto p-8">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl mb-4 shadow-xl">
            <BarChart3 className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-4">
            Press Release Bias Analyzer
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Advanced AI-powered detection algorithms to analyze press releases for potential bias and provide actionable insights
          </p>
        </div>

        {/* Main Analysis Card */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-8 mb-8 border border-white/20">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">Content Analysis</h2>
            <p className="text-gray-600">Choose your input method and provide content details</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center shadow-sm">
              <AlertCircle className="h-5 w-5 text-red-500 mr-3" />
              <span className="text-red-700 font-medium">{error}</span>
            </div>
          )}

          {/* Enhanced Input Method Selection */}
          <div className="mb-8">
            <label className="block text-sm font-semibold text-gray-800 mb-4">Choose Input Method</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => setInputMethod('text')}
                className={`flex flex-col items-center p-6 rounded-2xl border-2 transition-all duration-300 hover:scale-105 ${
                  inputMethod === 'text'
                    ? 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-400 shadow-lg'
                    : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className={`p-3 rounded-full mb-3 ${
                  inputMethod === 'text' ? 'bg-blue-600' : 'bg-gray-200'
                }`}>
                  <FileText className="h-6 w-6 text-white" />
                </div>
                <span className="font-semibold text-gray-800">Text Input</span>
                <span className="text-sm text-gray-600 mt-1">Paste your press release</span>
              </button>
              <button
                onClick={() => setInputMethod('url')}
                className={`flex flex-col items-center p-6 rounded-2xl border-2 transition-all duration-300 hover:scale-105 ${
                  inputMethod === 'url'
                    ? 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-400 shadow-lg'
                    : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className={`p-3 rounded-full mb-3 ${
                  inputMethod === 'url' ? 'bg-blue-600' : 'bg-gray-200'
                }`}>
                  <Link className="h-6 w-6 text-white" />
                </div>
                <span className="font-semibold text-gray-800">URL Input</span>
                <span className="text-sm text-gray-600 mt-1">Analyze web content</span>
              </button>
              <button
                onClick={() => setInputMethod('file')}
                className={`flex flex-col items-center p-6 rounded-2xl border-2 transition-all duration-300 hover:scale-105 ${
                  inputMethod === 'file'
                    ? 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-400 shadow-lg'
                    : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md'
                }`}
              >
                <div className={`p-3 rounded-full mb-3 ${
                  inputMethod === 'file' ? 'bg-blue-600' : 'bg-gray-200'
                }`}>
                  <Upload className="h-6 w-6 text-white" />
                </div>
                <span className="font-semibold text-gray-800">File Upload</span>
                <span className="text-sm text-gray-600 mt-1">Upload documents</span>
              </button>
            </div>
          </div>

          {/* Enhanced Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 bg-white/60 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all duration-300 shadow-sm hover:shadow-md"
                placeholder="Enter press release title"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <FileText className="h-5 w-5 text-gray-400" />
              </div>
            </div>
            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Company *</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-4 py-3 bg-white/60 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all duration-300 shadow-sm hover:shadow-md"
                placeholder="Enter company name"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <TrendingUp className="h-5 w-5 text-gray-400" />
              </div>
            </div>
          </div>

          <div className="mb-8">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Industry Sector</label>
            <div className="relative">
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-4 py-3 bg-white/60 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all duration-300 shadow-sm hover:shadow-md appearance-none"
              >
                <option value="general">General Business</option>
                <option value="technology">Technology & Software</option>
                <option value="finance">Financial Services</option>
                <option value="healthcare">Healthcare & Pharmaceuticals</option>
                <option value="energy">Energy & Utilities</option>
                <option value="retail">Retail & Consumer Goods</option>
                <option value="manufacturing">Manufacturing & Industrial</option>
                <option value="telecommunications">Telecommunications</option>
                <option value="transportation">Transportation & Logistics</option>
                <option value="entertainment">Media & Entertainment</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <div className="h-5 w-5 text-gray-400">▼</div>
              </div>
            </div>
          </div>

          {/* Content Input Section */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-semibold text-gray-700">
                Press Release Content {inputMethod === 'url' ? 'URL' : inputMethod === 'file' ? 'File' : ''}
              </label>
              <span className="text-xs text-gray-500">
                {inputMethod === 'text' ? 'Recommended: 200-2000 words' : inputMethod === 'url' ? 'Full article URL' : 'PDF, DOC, TXT files'}
              </span>
            </div>
            {inputMethod === 'text' && (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-4 py-3 bg-white/60 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all duration-300 shadow-sm hover:shadow-md resize-none"
                rows={6}
                placeholder="Paste your press release content here... Include the full text for comprehensive analysis."
              />
            )}
            {inputMethod === 'url' && (
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="w-full px-4 py-3 bg-white/60 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-all duration-300 shadow-sm hover:shadow-md"
                placeholder="https://example.com/press-release"
              />
            )}
            {inputMethod === 'file' && (
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-blue-400 hover:bg-blue-50 transition-all duration-300">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <span className="text-sm text-gray-600">Click to upload or drag and drop</span>
                  <span className="text-xs text-gray-500 block mt-1">PDF, DOC, DOCX, TXT</span>
                </label>
              </div>
            )}
          </div>

          {/* Additional Options */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={advancedAnalysis}
                  onChange={(e) => setAdvancedAnalysis(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-2 text-sm font-medium text-gray-700">Advanced Analysis</span>
              </label>
              <div className="flex items-center text-xs text-gray-500">
                <Info className="h-4 w-4 mr-1" />
                Deep sentiment & framing analysis
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={detailedReport}
                  onChange={(e) => setDetailedReport(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="ml-2 text-sm font-medium text-gray-700">Detailed Report</span>
              </label>
              <div className="flex items-center text-xs text-gray-500">
                <Info className="h-4 w-4 mr-1" />
                Comprehensive breakdown & recommendations
              </div>
            </div>
          </div>

          {/* Analyze Button */}
          <div className="mb-8">
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !title || !company || (!content && inputMethod !== 'file')}
              className={`w-full py-4 px-6 rounded-xl font-semibold text-white transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg hover:shadow-xl ${
                isAnalyzing
                  ? 'bg-gradient-to-r from-blue-400 to-indigo-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
              }`}
            >
              {isAnalyzing ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  <div className="text-center">
                    <div className="font-semibold">Analyzing Content...</div>
                    <div className="text-sm opacity-90">{progress}% Complete</div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 mr-2" />
                  <div className="text-center">
                    <div className="font-semibold">Analyze Press Release</div>
                    <div className="text-sm opacity-90">AI-powered bias detection</div>
                  </div>
                </div>
              )}
            </button>
          </div>

          {/* Progress Bar */}
          {isAnalyzing && (
            <div className="mt-6">
              <div className="bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full h-3 mb-3 shadow-inner">
                <div
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 h-3 rounded-full transition-all duration-500 ease-out shadow-lg"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-gray-700 mb-1">Advanced AI Analysis in Progress</p>
                <p className="text-xs text-gray-500">Scanning for sentiment, framing, language, and source bias</p>
              </div>
            </div>
          )}
        </div>

        {results && (
          <div className="mt-8">
            <BiasVisualization results={results} />
          </div>
        )}
      </div>
    </div>
  );
};

export default BiasAnalyzer;