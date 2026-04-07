# BuyGaram

BuyGaram is a  multi-vendor commerce platform built for the Nepali market. It combines customer purchasing, vendor business operations, and administrative governance in one unified system.

The project was designed to solve practical marketplace challenges: fragmented vendor workflows, inconsistent listing quality, and limited operational visibility across orders and payouts.

## Product Highlights

- Multi-tenant marketplace model with customer, vendor, and admin role boundaries
- Complete commerce lifecycle from product discovery to checkout and order tracking
- Vendor workspace for inventory, order handling, and business-level controls
- Admin workspace for moderation, oversight, and platform-wide operations
- Production-minded API and UI architecture with clear separation of concerns

## Business Use Case

BuyGaram targets real marketplace operations where multiple independent vendors list products on a single storefront. The system supports:

- Better catalog quality and listing consistency
- Faster operational response to order and payout events
- Controlled governance for platform trust and compliance
- Scalable growth from small vendor onboarding to larger catalog volumes

## Core Features

- Multi-vendor marketplace with vendor onboarding, catalog control, and listing management
- Product discovery with search, filters, sorting, and detailed product pages
- End-to-end commerce flow: cart, shipping, checkout, and order lifecycle tracking
- Role-based workspaces for customers, vendors, and administrators
- Secure authentication and profile management with token-based access control
- Product media upload and delivery pipeline for listing assets
- Operational visibility through analytics, payout handling, and order management

## Role-Based System Design

- Customer domain: browse catalog, manage cart, place orders, and track fulfillment status
- Vendor domain: manage products, monitor orders, and operate from a dedicated dashboard
- Admin domain: supervise platform activity, manage users and listings, and oversee order flows

## Architecture Overview

- Frontend application: modular React architecture with route-based pages and reusable UI components
- Backend service: Express-based REST API with controllers, middleware, and domain models
- Data layer: MongoDB with Mongoose schemas for users, products, carts, orders, vendors, and payouts
- State management: centralized client state using Redux Toolkit for predictable UI behavior
- Media handling: upload pipeline for product assets with managed storage paths

## Technology Stack

- Frontend: React, Vite, Redux Toolkit, React Router, Tailwind CSS
- Backend: Node.js, Express, MongoDB, Mongoose
- Authentication and authorization: JWT-based access control
- API architecture: RESTful services across commerce, users, vendors, and orders



## Tools and Infrastructure

- Runtime and package management: Node.js and npm
- CI quality gate: GitHub Actions checks for backend syntax and frontend production build
- Deployment targets: Render for API services and Vercel for frontend delivery
- Security middleware: Helmet, CORS policy controls, and request rate limiting
- File processing: Multer-based upload handling for product media


## Project Scope

BuyGaram is built as a scalable foundation for real marketplace operations, with clear separation between client experience, API services, and operational workflows. 