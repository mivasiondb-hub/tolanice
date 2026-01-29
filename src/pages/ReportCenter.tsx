import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Flag, Clock, CheckCircle, XCircle, AlertCircle, MessageCircle, Send, X } from 'lucide-react';
import { apiClient } from '@/lib/apiClient';
import { useCurrentUser } from '@/contexts/UserContext';
import { toast } from 'sonner';
import BottomNav from '@/components/layout/BottomNav';

interface Report {
  _id: string;
  reportType: string;
  description: string;
  status: 'pending' | 'under_review' | 'resolved' | 'dismissed';
  priority: string;
  createdAt: string;
  contentModel: string;
}

interface ReportsResponse {
  reports: Report[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

const ReportCenter = () => {
  const navigate = useNavigate();
  const { currentUser } = useCurrentUser();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved' | 'dismissed'>('all');
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      navigate('/signin');
      return;
    }
    loadReports();
  }, [currentUser, filter]);

  const loadReports = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    try {
      // Use POST instead of GET to send userId in body
      const response = await apiClient.post<ReportsResponse>('/reports/my-reports', {
        userId: currentUser._id
      });
      let filteredReports = response.reports || [];
      
      if (filter !== 'all') {
        filteredReports = filteredReports.filter((r: Report) => r.status === filter);
      }
      
      setReports(filteredReports);
    } catch (error: any) {
      console.error('Failed to load reports:', error);
      toast.error('Failed to load your reports');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'under_review':
        return <AlertCircle className="w-5 h-5 text-blue-500" />;
      case 'resolved':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'dismissed':
        return <XCircle className="w-5 h-5 text-gray-500" />;
      default:
        return <Flag className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'under_review':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'resolved':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'dismissed':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getReportTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      spam: 'Spam or misleading',
      harassment: 'Harassment or bullying',
      hate_speech: 'Hate speech',
      violence: 'Violence or threats',
      misinformation: 'False information',
      nudity: 'Nudity or sexual content',
      copyright: 'Copyright violation',
      impersonation: 'Impersonation',
      other: 'Other'
    };
    return labels[type] || type;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const handleContactAdmin = async () => {
    if (!currentUser) return;
    
    if (!contactSubject.trim() || !contactMessage.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setSending(true);
    try {
      await apiClient.post('/reports', {
        userId: currentUser._id,
        contentId: currentUser._id, // Use user's own ID - they're "reporting" themselves to contact admin
        contentModel: 'User', // Changed from 'Message' to 'User' since contentId is a User ID
        reportType: 'other',
        description: `📧 ADMIN CONTACT MESSAGE\n\n👤 From: ${currentUser.displayName} (@${currentUser.username})\n📧 Email: ${currentUser.email || 'Not provided'}\n\n📋 Subject: ${contactSubject}\n\n💬 Message:\n${contactMessage}\n\n---\n⚠️ This is a direct message from a user to the admin team.`
      });

      toast.success('Message sent to admin team successfully!');
      setShowContactModal(false);
      setContactSubject('');
      setContactMessage('');
      loadReports(); // Refresh to show the new message
    } catch (error: any) {
      console.error('Failed to send message:', error);
      const errorMsg = error.message || 'Failed to send message. Please try again.';
      toast.error(errorMsg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-4 p-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">Report Center</h1>
            <p className="text-sm text-muted-foreground">Track your submitted reports</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto">
          {(['all', 'pending', 'resolved', 'dismissed'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === status
                  ? 'bg-accent text-white'
                  : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-12">
            <Flag className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Reports Found</h3>
            <p className="text-muted-foreground text-sm">
              {filter === 'all' 
                ? "You haven't submitted any reports yet"
                : `No ${filter} reports found`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <div
                key={report._id}
                className="bg-card border border-border rounded-xl p-4 hover:border-accent/50 transition-colors"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(report.status)}
                    <div>
                      <h3 className="font-semibold text-foreground text-sm">
                        {getReportTypeLabel(report.reportType)}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {report.contentModel} • {formatDate(report.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(
                      report.status
                    )}`}
                  >
                    {report.status.replace('_', ' ')}
                  </span>
                </div>

                {/* Description */}
                {report.description && (
                  <div className="text-sm text-muted-foreground mb-3">
                    <p className="line-clamp-3 whitespace-pre-wrap break-words">
                      {report.description.length > 150 
                        ? `${report.description.substring(0, 150)}...` 
                        : report.description}
                    </p>
                  </div>
                )}

                {/* Priority Badge */}
                {report.priority && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded ${
                        report.priority === 'high' || report.priority === 'critical'
                          ? 'bg-red-500/20 text-red-400'
                          : report.priority === 'medium'
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-gray-500/20 text-gray-400'
                      }`}
                    >
                      {report.priority} priority
                    </span>
                  </div>
                )}

                {/* Status Message */}
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground">
                    {report.status === 'pending' && '⏳ Waiting for review by our team'}
                    {report.status === 'under_review' && '👀 Currently being reviewed'}
                    {report.status === 'resolved' && '✅ Action has been taken'}
                    {report.status === 'dismissed' && '❌ No action needed'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Contact Admin Button */}
      <button
        onClick={() => setShowContactModal(true)}
        className="fixed bottom-24 right-6 w-14 h-14 bg-accent hover:bg-accent/90 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 z-20"
        title="Contact Admin"
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      {/* Contact Admin Modal */}
      {showContactModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto border border-border">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border sticky top-0 bg-card">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-accent" />
                <h3 className="text-lg font-bold text-foreground">Contact Admin</h3>
              </div>
              <button
                onClick={() => setShowContactModal(false)}
                className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-foreground" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                <p className="text-blue-200 text-sm">
                  💬 Send a direct message to the admin team. They will review and respond as soon as possible.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Subject *
                </label>
                <input
                  type="text"
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder="What is this about?"
                  maxLength={100}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {contactSubject.length}/100 characters
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Message *
                </label>
                <textarea
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                  placeholder="Describe your issue or question in detail..."
                  rows={6}
                  maxLength={1000}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {contactMessage.length}/1000 characters
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleContactAdmin}
                  disabled={!contactSubject.trim() || !contactMessage.trim() || sending}
                  className="flex-1 px-4 py-2 bg-accent hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
                >
                  {sending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send Message
                    </>
                  )}
                </button>
                <button
                  onClick={() => setShowContactModal(false)}
                  className="px-4 py-2 bg-secondary hover:bg-secondary/80 text-foreground rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
};

export default ReportCenter;
