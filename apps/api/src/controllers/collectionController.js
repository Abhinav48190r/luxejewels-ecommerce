import collectionService from "../services/collectionService.js";
import { sendSuccess } from "../utils/response.js";

class CollectionController {
  async getAllCollections(req, res, next) {
    try {
      const collections = await collectionService.getAllCollections();
      sendSuccess(res, "Collections retrieved successfully", collections);
    } catch (error) {
      next(error);
    }
  }

  async getCollectionBySlug(req, res, next) {
    try {
      const collection = await collectionService.getCollectionBySlug(
        req.params.slug,
      );
      sendSuccess(res, "Collection retrieved successfully", collection);
    } catch (error) {
      next(error);
    }
  }

  async createCollection(req, res, next) {
    try {
      const collection = await collectionService.createCollection(req.body);
      sendSuccess(
        res,
        "Collection created successfully",
        collection,
        null,
        201,
      );
    } catch (error) {
      next(error);
    }
  }

  async updateCollection(req, res, next) {
    try {
      const collection = await collectionService.updateCollection(
        req.params.id,
        req.body,
      );
      sendSuccess(res, "Collection updated successfully", collection);
    } catch (error) {
      next(error);
    }
  }

  async deleteCollection(req, res, next) {
    try {
      const result = await collectionService.deleteCollection(req.params.id);
      sendSuccess(res, "Collection deleted successfully", result);
    } catch (error) {
      next(error);
    }
  }
}

export default new CollectionController();
