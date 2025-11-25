import React from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { AlertTriangle, CheckCircle, Info, TrendingUp, TrendingDown } from 'lucide-react';

interface BiasBreakdown {
  score: number;
  details: Record<string, unknown>;
  recommendations: string[];
}

interface AnalysisResults {
  overallScore: number;
  confidenceLevel: number;
  severity: string;
  breakdown: {
    sentiment: BiasBreakdown;
    omission: BiasBreakdown;
    source: BiasBreakdown;
    framing: BiasBreakdown;
    language: BiasBreakdown;
  };
  metadata?: {
    title: string;
    company: string;
    industry: string;
    wordCount: number;
    analysisDate: string;
  };
}

interface BiasVisualizationProps {
  results: AnalysisResults;
}

const BiasVisualization: React.FC<BiasVisualizationProps> = ({ results }) => {
  const getSeverityColor = (score: number) => {
    if (score >= 80) return '#dc2626'; // red-600
    if (score >= 60) return '#ea580c'; // orange-600
    if (score >= 40) return '#ca8a04'; // yellow-600
    if (score >= 20) return '#2563eb'; // blue-600
    return '#16a34a'; // green-600
  };

  const getSeverityBgColor = (score: number) => {
    if (score >= 80) return '#fef2f2'; // red-50
    if (score >= 60) return '#fff7ed'; // orange-50
    if (score >= 40) return '#fefce8'; // yellow-50
    if (score >= 20) return '#eff6ff'; // blue-50
    return '#f0fdf4'; // green-50
  };

  const getSeverityLabel = (score: number) => {
    if (score >= 80) return 'Critical';
    if (score >= 60) return 'High';
    if (score >= 40) return 'Moderate';
    if (score >= 20) return 'Low';
    return 'Minimal';
  };

  const getSeverityIcon = (score: number) => {
    if (score >= 80) return <AlertTriangle className="h-5 w-5 text-red-600" />;
    if (score >= 60) return <AlertTriangle className="h-5 w-5 text-orange-600" />;
    if (score >= 40) return <Info className="h-5 w-5 text-yellow-600" />;
    if (score >= 20) return <CheckCircle className="h-5 w-5 text-blue-600" />;
    return <CheckCircle className="h-5 w-5 text-green-600" />;
  };

  // Prepare data for visualizations
  const biasTypeData = [
    { name: 'Sentiment', score: results.breakdown.sentiment.score, fill: getSeverityColor(results.breakdown.sentiment.score) },
    { name: 'Omission', score: results.breakdown.omission.score, fill: getSeverityColor(results.breakdown.omission.score) },
    { name: 'Source', score: results.breakdown.source.score, fill: getSeverityColor(results.breakdown.source.score) },
    { name: 'Framing', score: results.breakdown.framing.score, fill: getSeverityColor(results.breakdown.framing.score) },
    { name: 'Language', score: results.breakdown.language.score, fill: getSeverityColor(results.breakdown.language.score) },
  ];

  const radarData = [
    {
      biasType: 'Sentiment',
      score: results.breakdown.sentiment.score,
      fullMark: 100,
    },
    {
      biasType: 'Omission',
      score: results.breakdown.omission.score,
      fullMark: 100,
    },
    {
      biasType: 'Source',
      score: results.breakdown.source.score,
      fullMark: 100,
    },
    {
      biasType: 'Framing',
      score: results.breakdown.framing.score,
      fullMark: 100,
    },
    {
      biasType: 'Language',
      score: results.breakdown.language.score,
      fullMark: 100,
    },
  ];

  const pieData = [
    { name: 'Bias-Free', value: 100 - results.overallScore, fill: '#16a34a' },
    { name: 'Bias Detected', value: results.overallScore, fill: getSeverityColor(results.overallScore) },
  ];

  return (
    <div className="space-y-8">
      {/* Enhanced Overall Score Card */}
      <div className="bg-gradient-to-br from-white to-gray-50 rounded-3xl shadow-2xl p-8 border border-white/20 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-900 bg-clip-text text-transparent">
            Bias Analysis Results
          </h3>
          <div className="flex items-center space-x-4">
            <div className={`px-6 py-3 rounded-2xl text-sm font-bold shadow-lg ${
              results.overallScore >= 80 ? 'bg-gradient-to-r from-red-500 to-red-600 text-white' :
              results.overallScore >= 60 ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white' :
              results.overallScore >= 40 ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white' :
              results.overallScore >= 20 ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white' :
              'bg-gradient-to-r from-green-500 to-green-600 text-white'
            }`}>
              {getSeverityLabel(results.overallScore)} Risk
            </div>
            {getSeverityIcon(results.overallScore)}
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Enhanced Score Display */}
          <div className="text-center">
            <div className="relative inline-flex items-center justify-center mb-6">
              <div className={`text-7xl font-extrabold bg-gradient-to-r ${
                results.overallScore >= 80 ? 'from-red-500 to-red-600' :
                results.overallScore >= 60 ? 'from-orange-500 to-orange-600' :
                results.overallScore >= 40 ? 'from-yellow-500 to-yellow-600' :
                results.overallScore >= 20 ? 'from-blue-500 to-blue-600' :
                'from-green-500 to-green-600'
              } bg-clip-text text-transparent`}>
                {results.overallScore}
              </div>
              <span className="text-3xl font-bold text-gray-400 ml-2">/100</span>
            </div>
            <div className="space-y-3">
              <p className="text-xl font-semibold text-gray-800">Overall Bias Score</p>
              <div className="flex items-center justify-center space-x-2">
                <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"></div>
                <span className="text-sm font-medium text-gray-600">
                  Confidence: {(results.confidenceLevel * 100).toFixed(0)}%
                </span>
              </div>
              <div className="mt-4 p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl">
                <p className="text-sm text-gray-700 leading-relaxed">
                  {results.overallScore >= 80 ? 'Critical bias detected - immediate attention required' :
                   results.overallScore >= 60 ? 'Significant bias identified - review recommended' :
                   results.overallScore >= 40 ? 'Moderate bias present - consider improvements' :
                   results.overallScore >= 20 ? 'Low bias levels - minor adjustments suggested' :
                   'Minimal bias - content appears well-balanced'}
                </p>
              </div>
            </div>
          </div>
          
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Enhanced Bias Type Breakdown */}
      <div className="bg-gradient-to-br from-white to-gray-50 rounded-3xl shadow-2xl p-8 border border-white/20">
        <h3 className="text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-900 bg-clip-text text-transparent mb-8">
          Detailed Bias Analysis
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <div>
            <h4 className="text-lg font-medium text-gray-800 mb-3">Bias Scores by Type</h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={biasTypeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="score" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Radar Chart */}
          <div>
            <h4 className="text-lg font-medium text-gray-800 mb-3">Bias Pattern Analysis</h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="biasType" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} />
                  <Radar
                    name="Bias Score"
                    dataKey="score"
                    stroke={getSeverityColor(results.overallScore)}
                    fill={getSeverityColor(results.overallScore)}
                    fillOpacity={0.3}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Breakdown */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Detailed Analysis</h3>
        
        <div className="space-y-4">
          {Object.entries(results.breakdown).map(([type, data]) => (
            <div key={type} className="border rounded-lg p-4" style={{ backgroundColor: getSeverityBgColor(data.score) }}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-lg font-medium capitalize" style={{ color: getSeverityColor(data.score) }}>
                  {type} Bias
                </h4>
                <div className="flex items-center space-x-2">
                  <span className="text-2xl font-bold" style={{ color: getSeverityColor(data.score) }}>
                    {data.score}
                  </span>
                  <span className="text-sm text-gray-500">/100</span>
                  {data.score > results.overallScore ? 
                    <TrendingUp className="h-4 w-4 text-red-500" /> : 
                    <TrendingDown className="h-4 w-4 text-green-500" />
                  }
                </div>
              </div>
              
              {data.details && Object.keys(data.details).length > 0 && (
                <div className="mb-3">
                  <h5 className="text-sm font-medium text-gray-700 mb-1">Key Findings:</h5>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {Object.entries(data.details).slice(0, 3).map(([key, value]) => (
                      <li key={key}>• {key}: {typeof value === 'number' ? value.toFixed(2) : String(value)}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {data.recommendations.length > 0 && (
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-1">Recommendations:</h5>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {data.recommendations.slice(0, 2).map((rec, index) => (
                      <li key={index}>• {rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Analysis Metadata */}
      {results.metadata && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Analysis Details</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-700">Company:</span>
              <p className="text-gray-600">{results.metadata.company}</p>
            </div>
            <div>
              <span className="font-medium text-gray-700">Industry:</span>
              <p className="text-gray-600 capitalize">{results.metadata.industry}</p>
            </div>
            <div>
              <span className="font-medium text-gray-700">Word Count:</span>
              <p className="text-gray-600">{results.metadata.wordCount}</p>
            </div>
            <div>
              <span className="font-medium text-gray-700">Analysis Date:</span>
              <p className="text-gray-600">{new Date(results.metadata.analysisDate).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BiasVisualization;