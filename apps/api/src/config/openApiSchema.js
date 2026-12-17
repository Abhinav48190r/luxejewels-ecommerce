// ============================================
// OpenAPI 3.0 schema for Tawk.to AI Assist
// Hosted at GET /openapi/tawk.yaml
// ============================================

const openApiSchema = `
openapi: 3.0.0
info:
  title: LuxeJewels AI Tools
  version: 1.0.0
  description: Backend tools for the LuxeJewels AI concierge chatbot

servers:
  - url: /api/ai/tools

paths:
  /products/search:
    get:
      summary: Search the product catalog
      description: Use this when the customer asks about a specific type of jewelry, stone, metal, brand, or keyword.
      operationId: searchProducts
      parameters:
        - name: query
          in: query
          required: true
          description: Search keyword (e.g. "diamond ring", "gold necklace", "ruby")
          schema:
            type: string
        - name: category
          in: query
          required: false
          description: Category slug filter (e.g. "rings", "necklaces")
          schema:
            type: string
        - name: minPrice
          in: query
          required: false
          schema:
            type: number
        - name: maxPrice
          in: query
          required: false
          schema:
            type: number
        - name: limit
          in: query
          required: false
          description: Max results (default 5)
          schema:
            type: integer
            default: 5
      responses:
        '200':
          description: Matching products

  /products/recommend:
    get:
      summary: Get product recommendations
      description: Use this when the customer asks for suggestions, bestsellers, or "what do you recommend".
      operationId: recommendProducts
      parameters:
        - name: category
          in: query
          required: false
          schema:
            type: string
        - name: minPrice
          in: query
          required: false
          schema:
            type: number
        - name: maxPrice
          in: query
          required: false
          schema:
            type: number
        - name: limit
          in: query
          required: false
          schema:
            type: integer
            default: 5
      responses:
        '200':
          description: Recommended products

  /orders/lookup:
    get:
      summary: Look up an order
      description: Use this when the customer asks about their order status, order details, or "where is my order". You MUST have BOTH the order number and email.
      operationId: lookupOrder
      parameters:
        - name: orderNumber
          in: query
          required: true
          description: The order number (e.g. "LUXE-12345")
          schema:
            type: string
        - name: email
          in: query
          required: true
          description: The email used to place the order
          schema:
            type: string
      responses:
        '200':
          description: Order details

  /orders/track:
    get:
      summary: Track a shipment
      description: Use this when the customer provides a tracking number or asks "where is my package".
      operationId: trackShipment
      parameters:
        - name: trackingNumber
          in: query
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Shipment tracking info

  /cart/add:
    post:
      summary: Add a product to the customer's cart
      description: Use this only when the customer explicitly says "add to cart" or "add to my bag". The customer must be signed in on the website.
      operationId: addToCart
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [email, productId]
              properties:
                email:
                  type: string
                  description: Customer email (identifies their account)
                productId:
                  type: string
                variantId:
                  type: string
                quantity:
                  type: integer
                  default: 1
      responses:
        '200':
          description: Cart updated

  /coupons/validate:
    post:
      summary: Validate a coupon code
      description: Use this when the customer asks about a coupon, discount code, or "do you have any offers".
      operationId: validateCoupon
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [code]
              properties:
                code:
                  type: string
                subtotal:
                  type: number
                  description: Current cart subtotal (optional — used to compute discount)
      responses:
        '200':
          description: Coupon validation result

components:
  securitySchemes:
    ApiKeyAuth:
      type: apiKey
      in: header
      name: X-AI-Api-Key

security:
  - ApiKeyAuth: []
`;

export default openApiSchema;
