import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User';
import { Session } from '../models/Session';
import { SessionStatus } from '../models/Session';
import { AppError } from '../utils/errors';
import mongoose from 'mongoose';

export const createUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { fullName, email, phone } = req.body;

    if (!fullName || !email || !phone) {
      throw new AppError('fullName, email, and phone are required', 400);
    }

    const user = await User.create({ fullName, email, phone });

    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid user ID', 400);
    }

    const user = await User.findById(id);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const userObjectId = new mongoose.Types.ObjectId(id);
    const now = new Date();

    const result = await Session.aggregate([
      {
        $match: {
          userId: userObjectId,
          status: { $in: [SessionStatus.BOOKED, SessionStatus.COMPLETED] },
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
        $facet: {
          upcomingSessions: [
            {
              $match: {
                status: SessionStatus.BOOKED,
                startTime: { $gt: now },
              },
            },
            { $sort: { startTime: 1 } },
          ],
          completedSessions: [
            {
              $match: {
                status: SessionStatus.COMPLETED,
              },
            },
            { $sort: { completedAt: -1 } },
          ],
        },
      },
    ]);

    const { upcomingSessions, completedSessions } = result[0] || {
      upcomingSessions: [],
      completedSessions: [],
    };

    res.status(200).json({
      success: true,
      data: {
        upcomingSessions,
        completedSessions,
      },
    });
  } catch (error) {
    next(error);
  }
};
