import express from 'express';
import mongoose from 'mongoose';
import Report from '../models/Report.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Submit a report (user-facing)
router.post('/', auth, async (req, res) => {
  try {
    const { contentId, contentModel, reportType, description } = req.body;

    console.log('Report submission:', { contentId, contentModel, reportType, userId: req.user._id });

    // Validate required fields
    if (!contentId || !contentModel || !reportType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(contentId)) {
      return res.status(400).json({ error: 'Invalid content ID format' });
    }

    // Validate contentModel
    const validModels = ['User', 'Post', 'Comment', 'Message', 'Story'];
    if (!validModels.includes(contentModel)) {
      return res.status(400).json({ error: 'Invalid content model' });
    }

    // Validate reportType
    const validTypes = ['spam', 'harassment', 'hate_speech', 'violence', 'misinformation', 'nudity', 'copyright', 'impersonation', 'other'];
    if (!validTypes.includes(reportType)) {
      return res.status(400).json({ error: 'Invalid report type' });
    }

    // Check if user already reported this content (skip for contact messages)
    const isContactMessage = reportType === 'other' && 
                            contentModel === 'User' && 
                            contentId === req.user._id.toString();
    
    if (!isContactMessage) {
      const existingReport = await Report.findOne({
        reporter: req.user._id,
        reportedContent: contentId,
        contentModel,
        status: { $in: ['pending', 'under_review'] }
      });

      if (existingReport) {
        return res.status(400).json({ error: 'You have already reported this content' });
      }
    }

    // Determine priority based on report type
    let priority = 'medium';
    if (['hate_speech', 'violence', 'harassment'].includes(reportType)) {
      priority = 'high';
    } else if (['spam', 'misinformation'].includes(reportType)) {
      priority = 'medium';
    } else {
      priority = 'low';
    }

    // Create report
    const report = new Report({
      reporter: req.user._id,
      reportedContent: contentId,
      contentModel,
      reportType,
      description: description || '',
      priority,
      status: 'pending'
    });

    await report.save();

    res.status(201).json({
      message: 'Report submitted successfully',
      report: {
        _id: report._id,
        status: report.status,
        createdAt: report.createdAt
      }
    });
  } catch (error) {
    console.error('Report submission error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ 
      error: 'Failed to submit report',
      details: error.message 
    });
  }
});

// Get user's own reports (GET)
router.get('/my-reports', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const reports = await Report.find({ reporter: req.user._id })
      .populate('reportedContent')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Report.countDocuments({ reporter: req.user._id });

    res.json({
      reports,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Fetch reports error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Get user's own reports (POST - for compatibility)
router.post('/my-reports', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.body;

    const reports = await Report.find({ reporter: req.user._id })
      .populate('reportedContent')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Report.countDocuments({ reporter: req.user._id });

    res.json({
      reports,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Fetch reports error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

export default router;
