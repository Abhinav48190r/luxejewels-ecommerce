import aiToolService from "../services/aiToolService.js";

export const searchProducts = async (req, res, _next) => {
  try {
    const data = await aiToolService.searchProducts(req.query);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const recommendProducts = async (req, res, _next) => {
  try {
    const data = await aiToolService.recommendProducts(req.query);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const lookupOrder = async (req, res, _next) => {
  try {
    const data = await aiToolService.lookupOrder(req.query);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const trackShipment = async (req, res, _next) => {
  try {
    const data = await aiToolService.trackShipment(req.query);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const addToCart = async (req, res, _next) => {
  try {
    const data = await aiToolService.addToCart(req.body);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const validateCoupon = async (req, res, _next) => {
  try {
    const data = await aiToolService.validateCoupon(req.body);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
