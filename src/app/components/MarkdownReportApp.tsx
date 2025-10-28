"use client";

import { useState } from "react";
import { useAuth } from "../../lib/hooks/useAuth";
import SignInWithGoogle from "../../components/SignInWithGoogle";
import AnimationCanvas from "./AnimationCanvas";
import { saveReport, getUserReports, deleteReport, exportReportToPDF, exportCurrentReportToPDF, ReportData } from "../../lib/firebase/firebaseUtils";

interface MarkdownSection {
  heading: string;
  content: string;
  id: string;
  animationCode?: string;
  hasCustomCode?: boolean;
}

export default function MarkdownReportApp() {
  const { user, loading, signOut } = useAuth();
  const [markdownContent, setMarkdownContent] = useState("");
  const [sections, setSections] = useState<MarkdownSection[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [savedReports, setSavedReports] = useState<ReportData[]>([]);
  const [reportTitle, setReportTitle] = useState("");

  const parseMarkdownSections = (markdown: string): MarkdownSection[] => {
    const lines = markdown.split('\n');
    const sections: MarkdownSection[] = [];
    let currentSection: MarkdownSection | null = null;

    for (const line of lines) {
      // Check if line is a heading (starts with #)
      if (line.trim().startsWith('#')) {
        // Save previous section if exists
        if (currentSection) {
          sections.push(currentSection);
        }
        
        // Create new section
        const heading = line.replace(/^#+\s*/, '').trim();
        currentSection = {
          heading,
          content: '',
          id: `section-${sections.length + 1}`
        };
      } else if (currentSection) {
        // Add content to current section
        currentSection.content += line + '\n';
      }
    }

    // Add the last section
    if (currentSection) {
      sections.push(currentSection);
    }

    return sections;
  };

  const handleMarkdownPaste = () => {
    if (!user) {
      alert("Please sign in with Google to paste markdown content.");
      return;
    }

    setIsProcessing(true);
    
    // Simulate processing delay
    setTimeout(() => {
      const parsedSections = parseMarkdownSections(markdownContent);
      setSections(parsedSections);
      setIsProcessing(false);
    }, 500);
  };

  const handleSignOut = () => {
    signOut();
  };

  const handleAnimationCodeChange = (sectionId: string, code: string, hasCustomCode: boolean) => {
    setSections(prevSections => 
      prevSections.map(section => 
        section.id === sectionId 
          ? { ...section, animationCode: code, hasCustomCode }
          : section
      )
    );
  };

  const handleSaveReport = async () => {
    if (!user || !reportTitle.trim() || sections.length === 0) {
      alert("Please provide a title and ensure you have processed content to save.");
      return;
    }

    setIsSaving(true);
    try {
      await saveReport({
        userId: user.uid,
        title: reportTitle.trim(),
        markdownContent,
        sections: sections.map(section => ({
          id: section.id,
          heading: section.heading,
          content: section.content,
          animationCode: section.animationCode || "",
          hasCustomCode: section.hasCustomCode || false,
        })),
      });
      alert("Report saved successfully!");
      setReportTitle("");
    } catch (error) {
      console.error("Error saving report:", error);
      alert("Failed to save report. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSavedReports = async () => {
    if (!user) return;
    
    try {
      const reports = await getUserReports(user.uid);
      setSavedReports(reports);
      setShowProfile(true);
    } catch (error) {
      console.error("Error loading reports:", error);
      alert("Failed to load saved reports. Please try again.");
    }
  };

  const handleLoadReport = (report: ReportData) => {
    setMarkdownContent(report.markdownContent);
    setSections(report.sections.map(section => ({
      id: section.id,
      heading: section.heading,
      content: section.content,
      animationCode: section.animationCode,
      hasCustomCode: section.hasCustomCode,
    })));
    setReportTitle(report.title);
    setShowProfile(false);
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm("Are you sure you want to delete this report?")) return;
    
    try {
      await deleteReport(reportId);
      setSavedReports(prev => prev.filter(report => report.id !== reportId));
      alert("Report deleted successfully!");
    } catch (error) {
      console.error("Error deleting report:", error);
      alert("Failed to delete report.");
    }
  };

  const handleExportReportToPDF = (report: ReportData) => {
    try {
      const filename = exportReportToPDF(report);
      alert(`PDF exported successfully: ${filename}`);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      alert("Failed to export PDF. Please try again.");
    }
  };

  const handleExportCurrentReportToPDF = () => {
    if (sections.length === 0) {
      alert("No content to export. Please process some markdown content first.");
      return;
    }
    
    try {
      const filename = exportCurrentReportToPDF(reportTitle, markdownContent, sections);
      alert(`PDF exported successfully: ${filename}`);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      alert("Failed to export PDF. Please try again.");
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-2xl font-bold text-gray-900">
              Markdown Report Animator
            </h1>
            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-3">
                  <button
                    onClick={handleLoadSavedReports}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    My Reports
                  </button>
                  <img
                    src={user.photoURL || ''}
                    alt="Profile"
                    className="w-8 h-8 rounded-full"
                  />
                  <span className="text-sm text-gray-900 font-medium">{user.displayName}</span>
                  <button
                    onClick={handleSignOut}
                    className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <SignInWithGoogle />
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user ? (
          /* Sign-in prompt */
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Sign in to Get Started
              </h2>
              <p className="text-lg text-gray-700 mb-8">
                Please sign in with Google to paste and process your markdown reports.
              </p>
              <SignInWithGoogle />
            </div>
          </div>
        ) : showProfile ? (
          /* Profile view - Saved Reports */
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">My Saved Reports</h2>
              <button
                onClick={() => setShowProfile(false)}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Back to Editor
              </button>
            </div>
            
            {savedReports.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow">
                <div className="text-4xl mb-4">📄</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No Saved Reports</h3>
                <p className="text-gray-600 mb-4">You haven't saved any reports yet.</p>
                <button
                  onClick={() => setShowProfile(false)}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Your First Report
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedReports.map((report) => (
                  <div key={report.id} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 truncate">
                      {report.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      {report.sections.length} section{report.sections.length !== 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      Created: {new Date(report.createdAt).toLocaleDateString()}
                    </p>
                    <div className="space-y-2">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleLoadReport(report)}
                          className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => handleDeleteReport(report.id!)}
                          className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
                        >
                          Delete
                        </button>
                      </div>
                      <button
                        onClick={() => handleExportReportToPDF(report)}
                        className="w-full bg-purple-600 text-white px-3 py-2 rounded-lg hover:bg-purple-700 transition-colors text-sm flex items-center justify-center space-x-2"
                      >
                        <span>📄</span>
                        <span>Export PDF</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Main app content */
          <div className="space-y-8">
            {/* Save Report Section */}
            {sections.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-900">Save & Export Report</h2>
                <div className="flex items-center space-x-4">
                  <input
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    placeholder="Enter report title..."
                    className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                  />
                  <button
                    onClick={handleSaveReport}
                    disabled={!reportTitle.trim() || isSaving}
                    className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {isSaving ? "Saving..." : "Save Report"}
                  </button>
                  <button
                    onClick={handleExportCurrentReportToPDF}
                    className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-2"
                  >
                    <span>📄</span>
                    <span>Export PDF</span>
                  </button>
                </div>
              </div>
            )}

            {/* Markdown input section with preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Input Section */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-900">Paste Your Markdown Report</h2>
                <textarea
                  value={markdownContent}
                  onChange={(e) => setMarkdownContent(e.target.value)}
                  placeholder="Paste your markdown report here..."
                  className="w-full h-80 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                  disabled={isProcessing}
                />
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleMarkdownPaste}
                    disabled={!markdownContent.trim() || isProcessing}
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {isProcessing ? "Processing..." : "Process Report"}
                  </button>
                </div>
              </div>

              {/* Preview Section */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-900">Live Preview</h2>
                <div className="h-80 overflow-y-auto border border-gray-300 rounded-lg p-4 bg-gray-50">
                  {markdownContent ? (
                    <div className="prose prose-sm max-w-none text-gray-900">
                      {markdownContent.split('\n').map((line, index) => {
                        if (line.trim().startsWith('#')) {
                          const level = line.match(/^#+/)?.[0].length || 1;
                          const text = line.replace(/^#+\s*/, '').trim();
                          const HeadingTag = `h${Math.min(level, 6)}` as keyof JSX.IntrinsicElements;
                          return (
                            <HeadingTag key={index} className="font-bold text-gray-900 mt-4 mb-2">
                              {text}
                            </HeadingTag>
                          );
                        } else if (line.trim()) {
                          return (
                            <p key={index} className="text-gray-700 mb-2">
                              {line}
                            </p>
                          );
                        } else {
                          return <br key={index} />;
                        }
                      })}
                    </div>
                  ) : (
                    <div className="text-gray-500 text-center py-8">
                      <div className="text-4xl mb-2">📝</div>
                      <p>Start typing to see a live preview of your markdown</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sections with animation canvases */}
            {sections.length > 0 && (
              <div className="space-y-8">
                <h2 className="text-2xl font-bold text-gray-900">Report Sections</h2>
                {sections.map((section, index) => (
                  <div key={section.id} className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-xl font-semibold mb-4 text-gray-900">
                      {section.heading}
                    </h3>
                    
                    {/* Animation Canvas */}
                    <div className="mb-6">
                      <AnimationCanvas
                        sectionId={section.id}
                        heading={section.heading}
                        content={section.content}
                        onAnimationCodeChange={handleAnimationCodeChange}
                        initialAnimationCode={section.animationCode}
                        initialHasCustomCode={section.hasCustomCode}
                      />
                    </div>

                    {/* Content preview */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="text-sm font-medium text-gray-900">Content Preview:</h4>
                        <button
                          onClick={() => {
                            const textarea = document.createElement('textarea');
                            textarea.value = section.content;
                            document.body.appendChild(textarea);
                            textarea.select();
                            document.execCommand('copy');
                            document.body.removeChild(textarea);
                            alert('Content copied to clipboard!');
                          }}
                          className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 transition-colors"
                        >
                          Copy All
                        </button>
                      </div>
                      <div className="text-sm text-gray-700 whitespace-pre-wrap max-h-32 overflow-y-auto border border-gray-200 rounded p-2 bg-white">
                        {section.content}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
