const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// API Routes
app.post('/api/simulate', (req, res) => {
    const config = req.body;
    const enginePath = path.join(__dirname, '../railcore_sim.exe');

    const child = spawn(enginePath, ['--config', JSON.stringify(config)]);

    let output = '';
    let errors = '';

    child.stdout.on('data', (data) => {
        output += data.toString();
    });

    child.stderr.on('data', (data) => {
        errors += data.toString();
    });

    child.on('close', (code) => {
        if (code === 0) {
            try {
                const result = JSON.parse(output.trim());
                res.json(result);
            } catch (e) {
                res.status(500).json({
                    status: 'error',
                    error: 'Failed to parse simulation output',
                    raw: output,
                    stderr: errors
                });
            }
        } else {
            res.status(500).json({
                status: 'error',
                error: 'Simulation engine failed',
                exitCode: code,
                stderr: errors
            });
        }
    });
});

app.get('/api/config', (req, res) => {
    const defaultConfig = {
        cache: {
            l1_size: 32768,
            l1_block_size: 64,
            l1_associativity: 4,
            l1_replacement: "LRU",
            l2_size: 524288,
            l2_block_size: 64,
            l2_associativity: 8,
            l2_replacement: "LRU",
            l3_size: 8388608,
            l3_block_size: 64,
            l3_associativity: 16,
            l3_replacement: "FIFO"
        },
        memory: {
            page_size: 4096,
            physical_memory_mb: 4096,
            swap_size_mb: 2048,
            tlb_size: 64,
            tlb_replacement: "LRU",
            page_replacement: "LRU"
        },
        io: {
            dma_enabled: true,
            interrupt_latency_cycles: 4,
            dma_bandwidth_bytes: 1000000000,
            programmed_io_cycles_per_byte: 1
        },
        workload: {
            request_count: 1000,
            pattern: "hotspot",
            seed: 42,
            fare_base: 150.00,
            tax_rate: 0.18,
            reservation_charge: 25.00
        }
    };
    res.json(defaultConfig);
});

app.get('/api/test', (req, res) => {
    res.json({ status: 'ok', message: 'RAILCORE X API is running' });
});

// Handle React routing - serve index.html for all non-API routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
    console.log(`RAILCORE X API server running on port ${PORT}`);
});

module.exports = app;