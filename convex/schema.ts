import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {operations} from "../shared/operationSchema";

import {leadFields,topic,eventType} from "../shared/work";
export default defineSchema({
  opsChecks: defineTable({
    host:v.string(), at:v.number(), code:v.number(), ms:v.number(), failures:v.number(), down:v.boolean(),
  }).index("host",["host"]),
  opsHistory: defineTable({
    at:v.number(), type:v.string(), subject:v.string(), ok:v.boolean(), detail:v.string(),
  }).index("at",["at"]).index("type",["type","at"]),
 studioContent:defineTable({topic,json:v.string(),revision:v.number()}).index("topic",["topic"]),
 studioLeads:defineTable({...leadFields,updated:v.number(),access:v.optional(v.string()),expires:v.optional(v.number())}).index("access",["access"]).index("source",["source"]),
 studioRenewals:defineTable({name:v.string(),due:v.string()}),
 studioEvents:defineTable({day:v.string(),kind:eventType,slug:v.string(),count:v.number()}).index("daily",["day","kind","slug"]),
  // Private operational records. Never joined into public project or settings queries.
  agencyWebsiteRegistry: defineTable({
    operations,
    name: v.string(),
    client: v.string(),
    siteUrl: v.string(),
    domain: v.string(),
    domainProvider: v.string(),
    renewalDate: v.string(),
    launchDate: v.optional(v.string()),
    repositoryUrl: v.string(),
    repositoryName: v.string(),
    localPath: v.optional(v.string()),
    credentialReference: v.string(),
    services: v.array(
      v.object({
        provider: v.string(),
        account: v.string(),
        project: v.string(),
        dashboardUrl: v.string(),
      }),
    ),
    notes: v.string(),
    tags: v.array(v.string()),
    status: v.union(
      v.literal("unknown"),
      v.literal("live"),
      v.literal("development"),
      v.literal("paused"),
    ),
    needsReview: v.boolean(),
    pinned: v.boolean(),
    archived: v.boolean(),
    revision: v.number(),
    recordKey: v.optional(v.string()),
    linkedProjectId: v.optional(v.id("agencyProjects")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_updated", ["updatedAt"])
    .index("by_project", ["linkedProjectId"])
    .index("by_recordKey", ["recordKey"]),
  agencyServices: defineTable({
    titleAr: v.string(),
    descriptionAr: v.string(),
    icon: v.string(),
    sortOrder: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_sortOrder", ["sortOrder"])
    .index("by_active", ["isActive"]),

  agencyProjects: defineTable({
    titleAr: v.string(),
    descriptionAr: v.string(),
    category: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    videoStorageId: v.optional(v.id("_storage")),
    previewImage: v.optional(v.string()),
    previewVideo: v.optional(v.string()),
    seedKey: v.optional(v.string()),
    slug: v.optional(v.string()),
    phone: v.optional(v.boolean()),
    result: v.optional(v.string()),
    liveUrl: v.optional(v.string()),
    challenge: v.optional(v.string()),
    solution: v.optional(v.string()),
    outcome: v.optional(v.string()),
    role: v.optional(v.string()),
    duration: v.optional(v.string()),
    featured: v.optional(v.boolean()),
    tags: v.array(v.string()),
    sortOrder: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_category", ["category"])
    .index("by_sortOrder", ["sortOrder"])
    .index("by_active", ["isActive"]),

  agencyPackages: defineTable({
    nameAr: v.string(),
    descriptionAr: v.optional(v.string()),
    price: v.number(),
    currency: v.string(),
    features: v.array(v.string()),
    isFeatured: v.optional(v.boolean()),
    sortOrder: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_sortOrder", ["sortOrder"])
    .index("by_active", ["isActive"]),

  agencyTestimonials: defineTable({
    clientName: v.string(),
    clientTitle: v.optional(v.string()),
    contentAr: v.string(),
    rating: v.optional(v.number()),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index("by_active", ["isActive"]),

  agencyContactRequests: defineTable({
    name: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    service: v.optional(v.string()),
    budget: v.optional(v.string()),
    timeline: v.optional(v.string()),
    message: v.string(),
    status: v.union(
      v.literal("new"),
      v.literal("contacted"),
      v.literal("closed"),
    ),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_createdAt", ["createdAt"]),

  agencySiteSettings: defineTable({
    phone: v.string(),
    whatsapp: v.string(),
    email: v.optional(v.string()),
    instagramUrl: v.optional(v.string()),
    twitterUrl: v.optional(v.string()),
    updatedAt: v.number(),
  }),

  // Invoices and quotations created from the admin panel
  agencyDocuments: defineTable({
    kind: v.union(v.literal("invoice"), v.literal("quote")),
    number: v.string(),
    year: v.number(),
    seq: v.number(),
    status: v.union(
      v.literal("draft"),
      v.literal("sent"),
      v.literal("accepted"),
      v.literal("paid"),
      v.literal("cancelled"),
    ),
    clientName: v.string(),
    clientCompany: v.optional(v.string()),
    clientPhone: v.optional(v.string()),
    clientEmail: v.optional(v.string()),
    issueDate: v.string(),
    dueDate: v.optional(v.string()),
    items: v.array(
      v.object({
        description: v.string(),
        qty: v.number(),
        unitPrice: v.number(),
      }),
    ),
    discount: v.number(),
    paidAmount: v.optional(v.number()),
    notes: v.optional(v.string()),
    sourceQuoteId: v.optional(v.id("agencyDocuments")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_kind_year_seq", ["kind", "year", "seq"])
    .index("by_sourceQuote", ["sourceQuoteId"]),

  // Company details printed on invoices (single row)
  agencyBillingInfo: defineTable({
    crNumber: v.optional(v.string()),
    bankName: v.optional(v.string()),
    accountName: v.optional(v.string()),
    iban: v.optional(v.string()),
    paymentTerms: v.optional(v.string()),
    quoteValidityDays: v.optional(v.number()),
    updatedAt: v.number(),
  }),

  agencyAdminSessions: defineTable({
    tokenHash: v.string(),
    // Optional for schema compatibility; sessions without an email must sign in again.
    email: v.optional(v.string()),
    expiresAt: v.number(),
    createdAt: v.number(),
  }).index("by_tokenHash", ["tokenHash"]),

  agencyRateLimits: defineTable({
    bucket: v.string(),
    count: v.number(),
    resetAt: v.number(),
  }).index("by_bucket", ["bucket"]),
});
