import { useState } from 'react';
import { X, Flag, AlertTriangle } from 'lucide-react';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';
import { useCurrentUser } from '@/contexts/UserContext';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  contentId: string;
  contentType: 'Post' | 'User' | 'Comment' | 'Story';
  contentDescription?: string;
}

const ReportModal = ({ isOpen, onClose, contentId, contentType, contentDescription }: ReportModalProps) => {
  const { currentUser } = useCurrentUser();
  const [reportType, setReportType] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reportTypes = [
    { value: 'spam', label: 'Spam or misleading', icon: '🚫' },
    { value: 'harassment', label: 'Harassment or bullying', icon: '😠' },
    { value: 'hate_speech', label: 'Hate speech or discrimination', icon: '⚠️' },
    { value: 'violence', label: 'Violence or threats', icon: '🔪' },
    { value: 'misinformation', label: 'False information', icon: '❌' },
    { value: 'nudity', label: 'Nudity or sexual content', icon: '🔞' },
    { value: 'copyright', label: 'Copyright violation', icon: '©️' },
    { value: 'impersonation', label: 'Impersonation', icon: '🎭' },
    { value: 'other', label: 'Other', icon: '📝' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      toast.error('You must be logged in to report content');
      return;
    }

    if (!reportType) {
      toast.error('Please select a reason for reporting');
      return;
    }

    setSubmitting(true);

    try {
      await apiClient.post('/reports', {
        userId: currentUser._id,
        contentId,
        contentModel: contentType,
        reportType,
        description
      });

      toast.success('Report submitted successfully. Our team will review it shortly.');
      onClose();
      setReportType('');
      setDescription('');
    } catch (error: any) {
      console.error('Report submission error:', error);
      if (error.message?.includes('already reported')) {
        toast.error('You have already reported this content');
      } else {
        toast.error('Failed to submit report. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Flag className="w-5 h-5 text-red-500" />
            <h3 className="text-lg font-bold text-white">Report {contentType}</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {contentDescription && (
            <div className="bg-slate-700/50 rounded-lg p-3">
              <p className="text-slate-300 text-sm">{contentDescription}</p>
            </div>
          )}

          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <p className="text-yellow-200 text-sm">
              False reports may result in action against your account. Please only report content that violates our community guidelines.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Why are you reporting this? *
            </label>
            <div className="space-y-2">
              {reportTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setReportType(type.value)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors text-left ${
                    reportType === type.value
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  <span className="text-xl">{type.icon}</span>
                  <span className="text-sm font-medium">{type.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Additional details (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
              placeholder="Provide any additional context that might help us review this report..."
              rows={4}
              maxLength={1000}
            />
            <p className="text-slate-400 text-xs mt-1">
              {description.length}/1000 characters
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={!reportType || submitting}
              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;
