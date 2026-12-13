import { PrismaClient } from "@prisma/client";
import {
  IAddMonthlyLimit,
  IGetMonthlyLimitParams,
  IUpdateMonthlyLimitParams,
} from "@shared/params";
import { MonthlyLimitModel } from "@shared/models";
import * as uuidBuffer from "uuid-buffer";
import { v4 } from "uuid";
import { PresentationService } from "@tracking/utils/presentationService";
import { DatabaseError, NotFoundError } from "@tracking/errors";
import { MonthlyLimitId } from "@shared/primitives";
import { recordTombstone } from "@tracking/utils/SyncUtils";

class MonthlyLimitService {
  private prisma: PrismaClient;
  private presentationService: PresentationService;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
    this.presentationService = new PresentationService();
  }

  async addMonthLimit(params: IAddMonthlyLimit): Promise<MonthlyLimitModel> {
    try {
      const { userId, limit, month, year, repeat } = params;
      const newMonthlyLimit = await this.prisma.monthlyLimit.create({
        data: {
          id: uuidBuffer.toBuffer(v4()),
          userId: userId,
          month: month,
          year: year,
          limit: Number(limit),
          repeat: repeat === true,
        },
      });
      return this.presentationService.toMonthLimitModel(newMonthlyLimit);
    } catch (error) {
      console.log(error);
      throw new DatabaseError("error in creating monthly limit in db");
    }
  }

  async getMonthlyLimitByUserId(
    params: IGetMonthlyLimitParams
  ): Promise<MonthlyLimitModel | null> {
    try {
      const { month, year, userId } = params;

      const monthLimit = await this.prisma.monthlyLimit.findUnique({
        where: {
          user_month_year_unique: {
            userId: userId,
            month: month,
            year: year,
          },
        },
      });

      if (!monthLimit) {
        return null;
      }

      return this.presentationService.toMonthLimitModel(monthLimit);
    } catch (error) {
      throw new DatabaseError("error in getting data for monthly limit");
    }
  }

  async updateMonthlyLimit(
    params: IUpdateMonthlyLimitParams
  ): Promise<MonthlyLimitModel> {
    try {
      const { id, month, year, limit, repeat } = params;

      const updatedLimit = await this.prisma.monthlyLimit.update({
        where: {
          id: uuidBuffer.toBuffer(id),
        },
        data: {
          month: month,
          year: year,
          limit: limit,
          repeat: repeat,
        },
      });

      return this.presentationService.toMonthLimitModel(updatedLimit);
    } catch (error) {
      console.log("error", error);
      throw new DatabaseError("error in updating the monthly limit");
    }
  }

  async deleteMonthlyLimit(id: MonthlyLimitId): Promise<void> {
    try {
      const limitId = uuidBuffer.toBuffer(id);
      const row = await this.prisma.monthlyLimit.findUnique({ where: { id: limitId } });
      if (!row) {
        throw new NotFoundError("Monthly limit not found");
      }
      await this.prisma.$transaction([
        this.prisma.monthlyLimit.delete({ where: { id: limitId } }),
        recordTombstone(this.prisma, "monthlyLimit", limitId, row.userId),
      ]);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError("error in deleting  monthly limit");
    }
  }
}

export default MonthlyLimitService;
