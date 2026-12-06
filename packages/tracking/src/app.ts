import dotenv from "dotenv";
dotenv.config({ path: "../../.env" });

import express, { Application } from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import ExpenseController from "@tracking/controllers/ExpenseController";
import ExpenseServices from "@tracking/services/ExpenseServices";
import ExpenseRoutes from "@tracking/routes/ExpenseRoutes";
import prisma from "@tracking/utils/prisma";
import { errorHandler } from "@tracking/middlewares/errorHandler";
import MonthlyLimitService from "@tracking/services/MonthlyLimitService";
import MonthlyLimitController from "@tracking/controllers/MonthlyLimitController";
import MonthlyLimitRoutes from "@tracking/routes/MonthlyLimitRoutes";
import UserService from "@tracking/services/UserService";
import UserRoutes from "@tracking/routes/UserRouter";
import UserController from "@tracking/controllers/UserController";
import InvestService from "@tracking/services/InvestService";
import InvestController from "@tracking/controllers/InvestController";
import InvestRoutes from "@tracking/routes/InvestRoutes";
import { authenticateToken } from "@tracking/middlewares/authenticateToken";
import { idempotency } from "@tracking/middlewares/idempotency";
import { LoanService } from "@tracking/services/LoanService";
import { LoanController } from "@tracking/controllers/LoanController";
import LoanRoutes from "@tracking/routes/LoanRoutes";
import { LoanPaymentService } from "@tracking/services/LoanPaymentService";
import { LoanPaymentController } from "@tracking/controllers/LoanPaymentController";
import LoanPaymentRoutes from "@tracking/routes/LoanPaymentRoutes";
import { SavingsGoalService } from "@tracking/services/SavingsGoalService";
import { SavingsGoalController } from "@tracking/controllers/SavingsGoalController";
import { SavingsEntryService } from "@tracking/services/SavingsEntryService";
import { SavingsEntryController } from "@tracking/controllers/SavingsEntryController";
import SavingsRoutes from "@tracking/routes/SavingsRoutes";
import { AccountService } from "@tracking/services/AccountService";
import { AccountController } from "@tracking/controllers/AccountController";
import { AccountMoveService } from "@tracking/services/AccountMoveService";
import { AccountMoveController } from "@tracking/controllers/AccountMoveController";
import AccountRoutes from "@tracking/routes/AccountRoutes";
import { RecurringRuleService } from "@tracking/services/RecurringRuleService";
import { RecurringRuleController } from "@tracking/controllers/RecurringRuleController";
import RecurringRuleRoutes from "@tracking/routes/RecurringRuleRoutes";
import CategoryService from "@tracking/services/CategoryService";
import CategoryController from "@tracking/controllers/CategoryController";
import CategoryRoutes from "@tracking/routes/CategoryRoutes";
import IncomeService from "@tracking/services/IncomeService";
import IncomeController from "@tracking/controllers/IncomeController";
import IncomeRoutes from "@tracking/routes/IncomeRoutes";
import IncomeCategoryService from "@tracking/services/IncomeCategoryService";
import IncomeCategoryController from "@tracking/controllers/IncomeCategoryController";
import IncomeCategoryRoutes from "@tracking/routes/IncomeCategoryRoutes";
import TransactionService from "@tracking/services/TransactionService";
import TransactionController from "@tracking/controllers/TransactionController";
import TransactionRoutes from "@tracking/routes/TransactionRoutes";
import TransactionSummaryService from "@tracking/services/TransactionSummaryService";
import TransactionSummaryController from "@tracking/controllers/TransactionSummaryController";
import TransactionSummaryRoutes from "@tracking/routes/TransactionSummaryRoutes";
import SyncService from "@tracking/services/SyncService";
import SyncController from "@tracking/controllers/SyncController";
import SyncRoutes from "@tracking/routes/SyncRoutes";
import openApiDocument from "@tracking/docs/openapi";

const app: Application = express();

app.use(cors());
app.use(express.json());

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument, {
    explorer: true,
  })
);

app.use(authenticateToken);
app.use(idempotency(prisma));

const expenseService = new ExpenseServices(prisma);
const expenseController = new ExpenseController(expenseService);
const expenseRoutes = new ExpenseRoutes(expenseController);

const monthlyLimitService = new MonthlyLimitService(prisma);
const monthlyLimitController = new MonthlyLimitController(monthlyLimitService);
const monthlyLimitRoutes = new MonthlyLimitRoutes(monthlyLimitController);

const userService = new UserService(prisma);
const userController = new UserController(userService);
const userRoutes = new UserRoutes(userController);

const loanService = new LoanService(prisma);
const loanController = new LoanController(loanService);
const loanRoutes = new LoanRoutes(loanController);

const loanPaymentService = new LoanPaymentService(prisma);
const loanPaymentController = new LoanPaymentController(loanPaymentService);
const loanPaymentRoutes = new LoanPaymentRoutes(loanPaymentController);

const accountRoutes = new AccountRoutes(
  new AccountController(new AccountService(prisma)),
  new AccountMoveController(new AccountMoveService(prisma))
);

const savingsRoutes = new SavingsRoutes(
  new SavingsGoalController(new SavingsGoalService(prisma)),
  new SavingsEntryController(new SavingsEntryService(prisma))
);

const recurringRuleService = new RecurringRuleService(prisma);
const recurringRuleController = new RecurringRuleController(recurringRuleService);
const recurringRuleRoutes = new RecurringRuleRoutes(recurringRuleController);

const investService = new InvestService(prisma);
const investController = new InvestController(investService);
const investRoutes = new InvestRoutes(investController);

const categoryService = new CategoryService(prisma);
const categoryController = new CategoryController(categoryService);
const categoryRoutes = new CategoryRoutes(categoryController);

const incomeService = new IncomeService(prisma);
const incomeController = new IncomeController(incomeService);
const incomeRoutes = new IncomeRoutes(incomeController);

const incomeCategoryService = new IncomeCategoryService(prisma);
const incomeCategoryController = new IncomeCategoryController(incomeCategoryService);
const incomeCategoryRoutes = new IncomeCategoryRoutes(incomeCategoryController);

const transactionService = new TransactionService(prisma);
const transactionController = new TransactionController(transactionService);
const transactionRoutes = new TransactionRoutes(transactionController);

const transactionSummaryService = new TransactionSummaryService(prisma);
const transactionSummaryController = new TransactionSummaryController(transactionSummaryService);
const transactionSummaryRoutes = new TransactionSummaryRoutes(transactionSummaryController);

const syncService = new SyncService(prisma);
const syncController = new SyncController(syncService);
const syncRoutes = new SyncRoutes(syncController);

app.use("/api/v0", expenseRoutes.registerExpenseRoutes());
app.use("/api/v0", monthlyLimitRoutes.registerMonthlyLimitRoutes());
app.use("/api/v0", userRoutes.registerUserRouter());
app.use("/api/v0", loanRoutes.registerLoanRoutes());
app.use("/api/v0", loanPaymentRoutes.registerLoanPaymentRoutes());
app.use("/api/v0", savingsRoutes.registerSavingsRoutes());
app.use("/api/v0", accountRoutes.registerAccountRoutes());
app.use("/api/v0", recurringRuleRoutes.registerRecurringRuleRoutes());
app.use("/api/v0", investRoutes.registerInvestRoutes());
app.use("/api/v0", categoryRoutes.registerCategoryRoutes());
app.use("/api/v0", incomeRoutes.registerIncomeRoutes());
app.use("/api/v0", incomeCategoryRoutes.registerIncomeCategoryRoutes());
app.use("/api/v0", transactionRoutes.registerTransactionRoutes());
app.use("/api/v0", transactionSummaryRoutes.registerRoutes());
app.use("/api/v0", syncRoutes.registerSyncRoutes());

app.use(errorHandler);

export default app;
