import orderService from "../services/orderService.js";
import { sendSuccess } from "../utils/response.js";

class OrderController {
  // ============================================
  // CUSTOMER METHODS
  // ============================================

  async createOrder(req, res, next) {
    try {
      const order = await orderService.createOrder(req.user.id, req.body);
      sendSuccess(res, "Order created successfully", order, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async getMyOrders(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const result = await orderService.getOrdersByUser(
        req.user.id,
        page,
        limit,
      );
      sendSuccess(
        res,
        "Orders retrieved successfully",
        result.orders,
        result.meta,
      );
    } catch (error) {
      next(error);
    }
  }

  async cancelMyOrder(req, res, next) {
    try {
      const order = await orderService.getOrderById(req.user.id, req.params.id);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
        return res.status(400).json({
          success: false,
          message: "Order cannot be cancelled in its current status",
        });
      }

      const result = await orderService.cancelOrder(req.params.id);
      sendSuccess(res, "Order cancelled successfully", result);
    } catch (error) {
      next(error);
    }
  }

  async getOrderById(req, res, next) {
    try {
      const order = await orderService.getOrderById(req.user.id, req.params.id);
      sendSuccess(res, "Order retrieved successfully", order);
    } catch (error) {
      next(error);
    }
  }

  // ============================================
  // ADMIN METHODS
  // ============================================

  async getAllOrders(req, res, next) {
    try {
      const result = await orderService.getAllOrders(req.query);
      sendSuccess(
        res,
        "Orders retrieved successfully",
        result.orders,
        result.meta,
      );
    } catch (error) {
      next(error);
    }
  }

  // 🆕 Get single order by ID — ADMIN (no user scope filter)
  async getOrderByIdAdmin(req, res, next) {
    try {
      const order = await orderService.getOrderByIdAdmin(req.params.id);
      sendSuccess(res, "Order retrieved successfully", order);
    } catch (error) {
      next(error);
    }
  }

  async updateOrderStatus(req, res, next) {
    try {
      const { status, paymentStatus, trackingNumber, trackingCompany, estimatedDays } = req.body;
      const order = await orderService.updateOrderStatus(req.params.id, status, paymentStatus, { trackingNumber, trackingCompany, estimatedDays });
      sendSuccess(res, "Order status updated successfully", order);
    } catch (error) {
      next(error);
    }
  }

  async cancelOrder(req, res, next) {
    try {
      const order = await orderService.cancelOrder(req.params.id, { byAdmin: true });
      sendSuccess(res, "Order cancelled successfully", order);
    } catch (error) {
      next(error);
    }
  }
}

export default new OrderController();
