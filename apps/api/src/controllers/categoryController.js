import categoryService from "../services/categoryService.js";
import { sendSuccess } from "../utils/response.js";

class CategoryController {
  async getAllCategories(req, res, next) {
    try {
      const categories = await categoryService.getAllCategories();
      sendSuccess(res, "Categories retrieved successfully", categories);
    } catch (error) {
      next(error);
    }
  }

  async getCategoryBySlug(req, res, next) {
    try {
      const category = await categoryService.getCategoryBySlug(req.params.slug);
      sendSuccess(res, "Category retrieved successfully", category);
    } catch (error) {
      next(error);
    }
  }

  async createCategory(req, res, next) {
    try {
      const category = await categoryService.createCategory(req.body);
      sendSuccess(res, "Category created successfully", category, null, 201);
    } catch (error) {
      next(error);
    }
  }

  async updateCategory(req, res, next) {
    try {
      const category = await categoryService.updateCategory(
        req.params.id,
        req.body,
      );
      sendSuccess(res, "Category updated successfully", category);
    } catch (error) {
      next(error);
    }
  }

  async deleteCategory(req, res, next) {
    try {
      const result = await categoryService.deleteCategory(req.params.id);
      sendSuccess(res, "Category deleted successfully", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new CategoryController();
