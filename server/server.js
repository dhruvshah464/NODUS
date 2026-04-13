/**
 * NODUS Backend Server - Main orchestrator
 * 
 * Express.js server running on port 3001
 * Handles generation, verification, and auto-fix workflows
 * 
 * Start with: node server.js
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Create Express app
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb' }));

// Request logging middleware
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path}`);
    next();
});

// Import route handlers
const generateRoute = require('./routes/generate.js');
const verifyRoute = require('./routes/verify.js');
const fixRoute = require('./routes/fix.js');
const fullPipelineRoute = require('./routes/fullPipeline.js');

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '3.0.0',
        name: 'NODUS Backend Server',
        uptime: process.uptime()
    });
});

// API Routes
app.use('/api/generate', generateRoute);
app.use('/api/verify', verifyRoute);
app.use('/api/fix', fixRoute);
app.use('/api/pipeline', fullPipelineRoute);

// Welcome endpoint
app.get('/api', (req, res) => {
    res.json({
        message: 'NODUS Backend API Server',
        version: '3.0.0',
        endpoints: {
            health: 'GET /health',
            generate: 'POST /api/generate',
            verify: 'POST /api/verify',
            fix: 'POST /api/fix',
            fullPipeline: 'POST /api/pipeline/full'
        },
        documentation: 'See https://docs.nodus.ai/backend'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        path: req.path,
        method: req.method
    });
});

// Error handler
app.use((error, req, res, next) => {
    console.error('Error:', error);
    res.status(500).json({
        error: error.message || 'Internal server error',
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log('\n' + '═'.repeat(60));
    console.log('🚀 NODUS Backend Server Started');
    console.log('═'.repeat(60));
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`🏥 Health: http://localhost:${PORT}/health`);
    console.log(`📚 API Docs: http://localhost:${PORT}/api`);
    console.log('═'.repeat(60));
    console.log('\nEndpoints:');
    console.log(`  POST /api/generate .............. Generate RTL from specs`);
    console.log(`  POST /api/verify ............... Verify RTL code`);
    console.log(`  POST /api/fix .................. Fix RTL issues`);
    console.log(`  POST /api/pipeline/full ........ Full corrective loop`);
    console.log('═'.repeat(60) + '\n');
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
    console.log('\n📴 Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('\n📴 Interrupted - shutting down...');
    process.exit(0);
});

module.exports = app;
