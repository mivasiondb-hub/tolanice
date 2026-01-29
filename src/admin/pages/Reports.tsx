import { useEffect, useState } from 'react';
import { adminApi } from '../lib/adminApi';
import { useAdminAuth } from '../contexts/AdminAuthContext';

interface Report {
  _id: string;
  reportType: string;
  contentModel: string;
  reportedContent: string;
  reporter: { _id: string; username: string; displayName: string; email?: string };
  description: string;
  status: 'pending' | 'under_review' | 'resolved' | 'dismissed';
  priority: string;
  createdAt: string;
  adminReply?: {
    message: string;
    repliedBy: { displayName: string };
    repliedAt: string;
  };
}

const Reports = () => {
  const { hasPermission } = useAdminAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved' | 'dismissed'>('pending');
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [resolveModal, setResolveModal] = useState<{ show: boolean; reportId: string | null; reason: string }>({
    show: false,
    reportId: null,
    reason: ''
  });
  const [dismissModal, setDismissModal] = useState<{ show: boolean; reportId: string | null; reason: string }>({
    show: false,
    reportId: null,
    reason: ''
  });
  const [successModal, setSuccessModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });
  const [errorModal, setErrorModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });
  const [replyModal, setReplyModal] = useState<{ 
    show: boolean; 
    reportId: string | null; 
    reporterName: string;
    replyMessage: string;
  }>({
    show: false,
    reportId: null,
    reporterName: '',
    replyMessage: ''
  });

  const loadReports = () => {
    setLoading(true);
    setError(null);
    adminApi.getReports({ status: filter === 'all' ? '' : filter })
      .then((data) => setReports(data.reports || []))
      .catch((err) => {
        console.error('Reports error:', err);
        setError(err.message || 'Failed to load reports');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (hasPermission('reports', 'view')) {
      loadReports();
    } else {
      setLoading(false);
      setError('You do not have permission to view reports');
    }
  }, [hasPermission, filter]);

  const handleResolve = async () => {
    if (!hasPermission('reports', 'resolve') || !resolveModal.reportId) return;
    
    const reportId = resolveModal.reportId;
    setProcessing(reportId);
    setResolveModal({ show: false, reportId: null, reason: '' });

    try {
      await adminApi.resolveReport(reportId, 'resolved', 'Resolved by admin');
      setReports(reports.map(r => r._id === reportId ? { ...r, status: 'resolved' as const } : r));
      setSuccessModal({ 
        show: true, 
        message: 'Report resolved successfully' 
      });
      setTimeout(() => setSuccessModal({ show: false, message: '' }), 3000);
    } catch (error: any) {
      console.error('Failed to resolve report:', error);
      setErrorModal({ 
        show: true, 
        message: error.message || 'Failed to resolve report. Please try again.' 
      });
    } finally {
      setProcessing(null);
    }
  };

  const handleDismiss = async () => {
    if (!hasPermission('reports', 'resolve') || !dismissModal.reportId) return;
    
    const reportId = dismissModal.reportId;
    setProcessing(reportId);
    setDismissModal({ show: false, reportId: null, reason: '' });
    
    try {
      await adminApi.dismissReport(reportId, 'Dismissed by admin');
      setReports(reports.map(r => r._id === reportId ? { ...r, status: 'dismissed' as const } : r));
      setSuccessModal({ 
        show: true, 
        message: 'Report dismissed successfully' 
      });
      setTimeout(() => setSuccessModal({ show: false, message: '' }), 3000);
    } catch (error: any) {
      console.error('Failed to dismiss report:', error);
      setErrorModal({ 
        show: true, 
        message: error.message || 'Failed to dismiss report. Please try again.' 
      });
    } finally {
      setProcessing(null);
    }
  };

  const getReportTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      spam: 'Spam',
      harassment: 'Harassment',
      hate_speech: 'Hate Speech',
      violence: 'Violence',
      misinformation: 'Misinformation',
      nudity: 'Nudity',
      copyright: 'Copyright',
      impersonation: 'Impersonation',
      other: 'Other'
    };
    return labels[type] || type;
  };

  const isContactMessage = (report: Report) => {
    return report.reportType === 'other' && 
           report.contentModel === 'User' && 
           report.description.includes('📧 ADMIN CONTACT MESSAGE');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Reports</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={loadReports}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors flex items-center gap-2"
            title="Refresh reports"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
          <div className="flex gap-2">
            {(['all', 'pending', 'resolved', 'dismissed'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg transition-colors capitalize ${
                  filter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {successModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-8 max-w-sm w-full text-center animate-scale-in">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Success!</h3>
            <p className="text-slate-300">{successModal.message}</p>
          </div>
        </div>
      )}

      {/* Error Modal */}
      {errorModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-8 max-w-sm w-full text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Error</h3>
            <p className="text-slate-300 mb-6">{errorModal.message}</p>
            <button
              onClick={() => setErrorModal({ show: false, message: '' })}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Resolve Confirmation Modal */}
      {resolveModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4">Resolve Report?</h3>
            <p className="text-slate-300 mb-2">
              Are you sure you want to mark this report as resolved?
            </p>
            <p className="text-slate-400 text-sm mb-2">
              Reason: <span className="text-white">{resolveModal.reason}</span>
            </p>
            <p className="text-slate-400 text-sm mb-6">
              This will close the report and mark it as handled.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleResolve}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
              >
                Resolve Report
              </button>
              <button
                onClick={() => setResolveModal({ show: false, reportId: null, reason: '' })}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dismiss Confirmation Modal */}
      {dismissModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4">Dismiss Report?</h3>
            <p className="text-slate-300 mb-2">
              Are you sure you want to dismiss this report?
            </p>
            <p className="text-slate-400 text-sm mb-2">
              Reason: <span className="text-white">{dismissModal.reason}</span>
            </p>
            <p className="text-slate-400 text-sm mb-6">
              This will close the report without taking action.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDismiss}
                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors font-medium"
              >
                Dismiss Report
              </button>
              <button
                onClick={() => setDismissModal({ show: false, reportId: null, reason: '' })}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {reports.map((report) => {
          const isContact = isContactMessage(report);
          return (
            <div 
              key={report._id} 
              className={`bg-slate-800 rounded-lg p-6 ${isContact ? 'border-2 border-blue-500/50' : ''}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    {isContact && (
                      <span className="px-2 py-1 text-xs font-medium bg-blue-600/30 text-blue-300 rounded flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        Contact Message
                      </span>
                    )}
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      report.status === 'pending' ? 'bg-yellow-600/20 text-yellow-400' :
                      report.status === 'under_review' ? 'bg-blue-600/20 text-blue-400' :
                      report.status === 'resolved' ? 'bg-green-600/20 text-green-400' :
                      'bg-gray-600/20 text-gray-400'
                    }`}>
                      {report.status.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-1 text-xs font-medium bg-purple-600/20 text-purple-400 rounded">
                      {report.contentModel}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      report.priority === 'critical' ? 'bg-red-600/20 text-red-400' :
                      report.priority === 'high' ? 'bg-orange-600/20 text-orange-400' :
                      report.priority === 'medium' ? 'bg-yellow-600/20 text-yellow-400' :
                      'bg-gray-600/20 text-gray-400'
                    }`}>
                      {report.priority} priority
                    </span>
                  </div>
                  <p className="text-white font-medium">{getReportTypeLabel(report.reportType)}</p>
                  <p className="text-slate-400 text-sm">
                    {isContact ? 'From' : 'Reported by'} @{report.reporter.username}
                    {report.reporter.email && ` (${report.reporter.email})`}
                  </p>
                </div>
                <span className="text-slate-400 text-sm">
                  {new Date(report.createdAt).toLocaleDateString()} {new Date(report.createdAt).toLocaleTimeString()}
                </span>
              </div>
              
              <div className={`text-slate-300 mb-4 whitespace-pre-wrap ${isContact ? 'bg-slate-900/50 p-4 rounded-lg' : ''}`}>
                {report.description}
              </div>
              
              {report.status === 'pending' && hasPermission('reports', 'resolve') && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setResolveModal({ 
                      show: true, 
                      reportId: report._id, 
                      reason: getReportTypeLabel(report.reportType)
                    })}
                    disabled={processing === report._id}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded transition-colors"
                  >
                    {processing === report._id ? 'Processing...' : isContact ? 'Mark as Handled' : 'Resolve'}
                  </button>
                  <button
                    onClick={() => setDismissModal({ 
                      show: true, 
                      reportId: report._id, 
                      reason: getReportTypeLabel(report.reportType)
                    })}
                    disabled={processing === report._id}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded transition-colors"
                  >
                    {processing === report._id ? 'Processing...' : 'Dismiss'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {reports.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          No reports found
        </div>
      )}
    </div>
  );
};

export default Reports;
