import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "PACEE API",
      version: "1.0.0",
      description: "PACEE sports venue booking platform REST API",
    },
    servers: [
      { url: "http://localhost:5000", description: "Local" },
      { url: "https://pacee-backend.onrender.com", description: "Production" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Firebase ID token obtained from the client SDK",
        },
      },
      schemas: {
        MatchMergeOfferState: {
          type: "string",
          enum: ["pending", "accepted_by_one", "declined", "expired", "cancelled", "invalidated", "completed"],
        },
        MatchMergeDecision: {
          type: "object",
          properties: {
            matchId: { type: "string", format: "uuid" },
            organizerId: { type: "string", format: "uuid" },
            decision: { type: "string", enum: ["pending", "accepted", "declined"] },
            decidedAt: { type: "string", format: "date-time", nullable: true },
          },
        },
        MatchMergeMatchSummary: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            title: { type: "string" },
            sportId: { type: "integer" },
            sportName: { type: "string" },
            startDate: { type: "string", format: "date" },
            startTime: { type: "string" },
            timeFlexible: { type: "boolean" },
            venue: {
              type: "object",
              nullable: true,
              properties: {
                id: { type: "integer" },
                name: { type: "string", nullable: true },
                city: { type: "string", nullable: true },
              },
            },
            locationText: { type: "string", nullable: true },
            playerCount: { type: "integer" },
            capacity: { type: "integer" },
            remainingSlots: { type: "integer" },
            skillLevel: { type: "string" },
            organizerReliability: { type: "number", nullable: true },
            depositAmount: { type: "number" },
          },
        },
        MatchMergePagination: {
          type: "object",
          properties: {
            page: { type: "integer" },
            limit: { type: "integer", maximum: 50 },
            total: { type: "integer" },
            hasMore: { type: "boolean" },
          },
        },
        MatchMergeOffer: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            matchAId: { type: "string", format: "uuid", nullable: true },
            matchBId: { type: "string", format: "uuid", nullable: true },
            state: { $ref: "#/components/schemas/MatchMergeOfferState" },
            expiresAt: { type: "string", format: "date-time", nullable: true },
            canonicalMatchId: { type: "string", format: "uuid", nullable: true },
          },
        },
        MatchMergeOfferDetails: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            state: { $ref: "#/components/schemas/MatchMergeOfferState" },
            expiresAt: { type: "string", format: "date-time", nullable: true },
            canonicalMatchId: { type: "string", format: "uuid", nullable: true },
            matches: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid" },
                  title: { type: "string" },
                  startDate: { type: "string", format: "date" },
                  startTime: { type: "string" },
                },
              },
            },
            decisions: { type: "array", items: { $ref: "#/components/schemas/MatchMergeDecision" } },
          },
        },
        MatchMergeDecisionResult: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            state: { $ref: "#/components/schemas/MatchMergeOfferState" },
            canonicalMatchId: { type: "string", format: "uuid", nullable: true },
            participantCount: { type: "integer" },
            capacity: { type: "integer" },
            depositTermsDiffer: { type: "boolean" },
            idempotent: { type: "boolean" },
          },
        },
      },
    },
  },
  apis: [
    "./src/routes/auth.routes.js",
    "./src/routes/profile.routes.js",
    "./src/routes/venues.routes.js",
    "./src/routes/bookings.routes.js",
    "./src/routes/payments.routes.js",
    "./src/routes/chat.routes.js",
    "./src/routes/matches.routes.js",
    "./src/routes/matchToMatchMerge.routes.js",
    "./src/routes/competitiveRating.routes.js",
    "./src/routes/playCalls.routes.js",
    "./src/routes/blocks.routes.js",
    "./src/routes/reports.routes.js",
    "./src/routes/notifications.routes.js",
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
