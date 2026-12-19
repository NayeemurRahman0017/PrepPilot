import Application from '../models/Application.js';
import InternalJob from '../models/InternalJob.js';
import Interview from '../models/Interview.js';
import Notification from '../models/Notification.js';

const parseTimeToMinutes = (value) => {
    if (typeof value !== 'string') return null;
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
    return match ? (Number(match[1]) * 60) + Number(match[2]) : null;
};

const validateInterviewInput = (body) => {
    if (!body.date || !body.startTime || !body.type) {
        return 'Date, start time, and interview type are required';
    }

    const date = new Date(body.date);
    if (Number.isNaN(date.getTime())) return 'Invalid interview date';

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const interviewDay = new Date(date);
    interviewDay.setHours(0, 0, 0, 0);
    if (interviewDay < today) return 'Interview date cannot be in the past';

    const startMinutes = parseTimeToMinutes(body.startTime);
    if (startMinutes === null) return 'Invalid interview start time';

    let endMinutes = null;
    if (body.endTime) {
        endMinutes = parseTimeToMinutes(body.endTime);
        if (endMinutes === null) return 'Invalid interview end time';
        if (endMinutes <= startMinutes) return 'Interview end time must be after start time';
    }

    if (!['online', 'offline'].includes(body.type)) {
        return 'Interview type must be online or offline';
    }
    if (body.meetingLink && body.type !== 'online') {
        return 'Meeting link is allowed only for online interviews';
    }

    const durationMinutes = endMinutes === null
        ? (Number.isInteger(Number(body.durationMinutes)) ? Number(body.durationMinutes) : null)
        : endMinutes - startMinutes;
    if (durationMinutes !== null && (durationMinutes < 1 || durationMinutes > 1440)) {
        return 'Interview duration must be between 1 and 1440 minutes';
    }

    return null;
};

const getOwnedInternalJob = async (application, posterId) => {
    if (!application.jobId) return null;
    const prefix = 'platform_';
    const jobId = application.jobId.startsWith(prefix)
        ? application.jobId.slice(prefix.length)
        : application.jobId;
    return jobId ? InternalJob.findOne({ _id: jobId, employer: posterId }) : null;
};

const findConflict = async ({ posterId, candidateId, date, startTime, endTime, excludeId }) => {
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = endTime ? parseTimeToMinutes(endTime) : null;
    if (startMinutes === null) return null;

    const day = new Date(date);
    day.setHours(0, 0, 0, 0);
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);

    const interviews = await Interview.find({
        _id: excludeId ? { $ne: excludeId } : { $exists: true },
        status: { $ne: 'cancelled' },
        date: { $gte: day, $lt: nextDay },
        $or: [{ poster: posterId }, { candidate: candidateId }],
    });

    return interviews.find((interview) => {
        const existingStart = parseTimeToMinutes(interview.startTime);
        if (existingStart === null) return false;
        const existingEnd = interview.endTime
            ? parseTimeToMinutes(interview.endTime)
            : existingStart + (interview.durationMinutes || 60);
        const proposedEnd = endMinutes ?? startMinutes + 60;
        return startMinutes < existingEnd && proposedEnd > existingStart;
    }) || null;
};

const getDuration = (body) => {
    const startMinutes = parseTimeToMinutes(body.startTime);
    const endMinutes = body.endTime ? parseTimeToMinutes(body.endTime) : null;
    return endMinutes === null
        ? (Number(body.durationMinutes) || 60)
        : endMinutes - startMinutes;
};

export const scheduleInterview = async (req, res) => {
    try {
        const validationError = validateInterviewInput(req.body);
        if (validationError) {
            return res.status(400).json({ success: false, message: validationError });
        }

        const application = await Application.findById(req.params.applicationId);
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        const job = await getOwnedInternalJob(application, req.user._id);
        if (!job) {
            return res.status(403).json({ success: false, message: 'You do not own this application' });
        }
        if (application.status !== 'selected') {
            return res.status(400).json({ success: false, message: 'Only selected candidates can be scheduled' });
        }

        const existing = await Interview.findOne({
            application: application._id,
            status: { $ne: 'cancelled' },
        });
        if (existing) {
            return res.status(409).json({ success: false, message: 'This application already has a scheduled interview' });
        }

        const conflict = await findConflict({
            posterId: req.user._id,
            candidateId: application.user,
            date: req.body.date,
            startTime: req.body.startTime,
            endTime: req.body.endTime,
        });
        if (conflict) {
            return res.status(409).json({ success: false, message: 'The interview conflicts with an existing schedule' });
        }

        const durationMinutes = getDuration(req.body);
        const historyEntry = {
            action: 'scheduled',
            date: new Date(req.body.date),
            startTime: req.body.startTime,
            endTime: req.body.endTime || undefined,
            durationMinutes,
            type: req.body.type,
            instructions: req.body.instructions?.trim() || '',
            meetingLink: req.body.meetingLink?.trim() || undefined,
            changedBy: req.user._id,
        };

        const interview = await Interview.create({
            application: application._id,
            job: job._id,
            poster: req.user._id,
            candidate: application.user,
            status: 'scheduled',
            ...historyEntry,
            history: [historyEntry],
        });

        application.status = 'interview-scheduled';
        application.interview = {
            status: 'scheduled',
            date: interview.date,
            startTime: interview.startTime,
            endTime: interview.endTime,
            durationMinutes: interview.durationMinutes,
            type: interview.type,
            instructions: interview.instructions,
            meetingLink: interview.meetingLink,
            history: [{ ...historyEntry }],
        };
        application.statusHistory.push({ status: 'interview-scheduled', note: 'Interview scheduled' });
        await application.save();

        await Notification.create({
            recipient: application.user,
            type: 'interview_scheduled',
            title: 'Interview scheduled',
            message: `Your interview for ${application.jobTitle} has been scheduled for ${interview.date.toISOString().slice(0, 10)} at ${interview.startTime}.`,
            link: '/applications',
            application: application._id,
            job: job._id,
        });

        res.status(201).json({ success: true, data: interview });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const rescheduleInterview = async (req, res) => {
    try {
        const validationError = validateInterviewInput(req.body);
        if (validationError) {
            return res.status(400).json({ success: false, message: validationError });
        }

        const interview = await Interview.findOne({
            _id: req.params.id,
            poster: req.user._id,
            status: { $ne: 'cancelled' },
        });
        if (!interview) {
            return res.status(404).json({ success: false, message: 'Interview not found' });
        }

        const application = await Application.findById(interview.application);
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        const conflict = await findConflict({
            posterId: req.user._id,
            candidateId: interview.candidate,
            date: req.body.date,
            startTime: req.body.startTime,
            endTime: req.body.endTime,
            excludeId: interview._id,
        });
        if (conflict) {
            return res.status(409).json({ success: false, message: 'The interview conflicts with an existing schedule' });
        }

        const durationMinutes = getDuration(req.body);
        const historyEntry = {
            action: 'rescheduled',
            date: new Date(req.body.date),
            startTime: req.body.startTime,
            endTime: req.body.endTime || undefined,
            durationMinutes,
            type: req.body.type,
            instructions: req.body.instructions?.trim() || interview.instructions || '',
            meetingLink: req.body.meetingLink?.trim() || interview.meetingLink,
            changedBy: req.user._id,
        };

        interview.status = 'rescheduled';
        interview.date = historyEntry.date;
        interview.startTime = historyEntry.startTime;
        interview.endTime = historyEntry.endTime;
        interview.durationMinutes = historyEntry.durationMinutes;
        interview.type = historyEntry.type;
        interview.instructions = historyEntry.instructions;
        interview.meetingLink = historyEntry.meetingLink;
        interview.history.push(historyEntry);
        await interview.save();

        application.status = 'interview-scheduled';
        application.interview = {
            status: 'rescheduled',
            date: interview.date,
            startTime: interview.startTime,
            endTime: interview.endTime,
            durationMinutes: interview.durationMinutes,
            type: interview.type,
            instructions: interview.instructions,
            meetingLink: interview.meetingLink,
            history: [...(application.interview?.history || []), { ...historyEntry }],
        };
        application.statusHistory.push({ status: 'interview-scheduled', note: 'Interview rescheduled' });
        await application.save();

        await Notification.create({
            recipient: application.user,
            type: 'interview_rescheduled',
            title: 'Interview rescheduled',
            message: `Your interview for ${application.jobTitle} has been rescheduled for ${interview.date.toISOString().slice(0, 10)} at ${interview.startTime}.`,
            link: '/applications',
            application: application._id,
            job: interview.job,
        });

        res.status(200).json({ success: true, data: interview });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const cancelInterview = async (req, res) => {
    try {
        const interview = await Interview.findOne({
            _id: req.params.id,
            poster: req.user._id,
            status: { $ne: 'cancelled' },
        });
        if (!interview) {
            return res.status(404).json({ success: false, message: 'Interview not found' });
        }

        const application = await Application.findById(interview.application);
        if (!application) {
            return res.status(404).json({ success: false, message: 'Application not found' });
        }

        const historyEntry = {
            action: 'cancelled',
            date: interview.date,
            startTime: interview.startTime,
            endTime: interview.endTime,
            durationMinutes: interview.durationMinutes,
            type: interview.type,
            instructions: interview.instructions,
            meetingLink: interview.meetingLink,
            changedBy: req.user._id,
        };

        interview.status = 'cancelled';
        interview.history.push(historyEntry);
        await interview.save();

        application.status = 'selected';
        application.interview.status = 'cancelled';
        application.interview.history.push({ ...historyEntry });
        application.statusHistory.push({ status: 'selected', note: 'Interview cancelled' });
        await application.save();

        await Notification.create({
            recipient: application.user,
            type: 'interview_cancelled',
            title: 'Interview cancelled',
            message: `Your interview for ${application.jobTitle} has been cancelled.`,
            link: '/applications',
            application: application._id,
            job: interview.job,
        });

        res.status(200).json({ success: true, data: interview });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getPosterInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ poster: req.user._id })
            .populate('candidate', 'name email profileImage jobTitle')
            .populate('application', 'jobTitle status matchScore')
            .populate('job', 'title company')
            .sort({ date: 1, startTime: 1 });

        res.status(200).json({
            success: true,
            data: interviews,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getCandidateInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ candidate: req.user._id })
            .populate('job', 'title company location')
            .populate('poster', 'name company profileImage')
            .populate('application', 'jobTitle status')
            .sort({ date: 1, startTime: 1 });

        res.status(200).json({
            success: true,
            data: interviews,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
