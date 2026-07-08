import { Request, Response, NextFunction } from 'express';
import { Session, SessionStatus } from '../models/Session';
import { Teacher } from '../models/Teacher';
import { User } from '../models/User';
import { AppError } from '../utils/errors';
import mongoose from 'mongoose';

export const createSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { teacherId, startTime, endTime } = req.body;

    if (!teacherId || !startTime || !endTime) {
      throw new AppError('teacherId, startTime, and endTime are required', 400);
    }

    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      throw new AppError('Invalid teacher ID', 400);
    }

    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      throw new AppError('Teacher not found', 404);
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new AppError('Invalid startTime or endTime', 400);
    }

    if (end <= start) {
      throw new AppError('endTime must be greater than startTime', 400);
    }

    const session = await Session.create({
      teacherId,
      startTime: start,
      endTime: end,
      status: SessionStatus.AVAILABLE,
    });

    res.status(201).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

export const getAvailableSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { dateTimestamp } = req.query;

    if (!dateTimestamp) {
      throw new AppError('dateTimestamp query parameter is required', 400);
    }

    const timestamp = Number(dateTimestamp);
    if (isNaN(timestamp)) {
      throw new AppError('dateTimestamp must be a valid number', 400);
    }

    const date = new Date(timestamp);
    if (isNaN(date.getTime())) {
      throw new AppError('Invalid dateTimestamp', 400);
    }

    const startOfDay = new Date(Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      0, 0, 0, 0
    ));

    const endOfDay = new Date(Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      23, 59, 59, 999
    ));

    const sessions = await Session.aggregate([
      {
        $match: {
          status: SessionStatus.AVAILABLE,
          startTime: { $gte: startOfDay, $lte: endOfDay },
        },
      },
      {
        $lookup: {
          from: 'teachers',
          localField: 'teacherId',
          foreignField: '_id',
          as: 'teacher',
        },
      },
      {
        $unwind: {
          path: '$teacher',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $sort: { startTime: 1 },
      },
    ]);

    res.status(200).json({
      success: true,
      data: sessions,
    });
  } catch (error) {
    next(error);
  }
};

export const bookSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { userId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid session ID', 400);
    }

    if (!userId) {
      throw new AppError('userId is required', 400);
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new AppError('Invalid user ID', 400);
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const session = await Session.findById(id);
    if (!session) {
      throw new AppError('Session not found', 404);
    }

    if (session.status !== SessionStatus.AVAILABLE) {
      throw new AppError('Only AVAILABLE sessions can be booked', 409);
    }

    session.status = SessionStatus.BOOKED;
    session.userId = new mongoose.Types.ObjectId(userId);
    await session.save();

    res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

export const completeSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid session ID', 400);
    }

    const session = await Session.findById(id);
    if (!session) {
      throw new AppError('Session not found', 404);
    }

    if (session.status !== SessionStatus.BOOKED) {
      throw new AppError('Only BOOKED sessions can be marked as completed', 409);
    }

    session.status = SessionStatus.COMPLETED;
    session.completedAt = new Date();
    await session.save();

    res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
};
