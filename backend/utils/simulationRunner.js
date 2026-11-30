const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const fileManager = require('./fileManager');

const EXECUTABLE_PATH = fileManager.getExecutablePath();
const EXECUTION_TIMEOUT = 30000;
const MAX_OUTPUT_SIZE = 1024 * 1024; // 1MB max output

async function runSimulation(config) {
  const simId = `sim_${Date.now()}_${uuidv4().slice(0, 8)}`;
  const startTime = new Date().toISOString();

  const simDir = fileManager.createSimulationDir(simId);
  const configPath = fileManager.writeConfigFile(simDir, config);

  let result;
  try {
    result = await executeExecutable(configPath, simId);

    const output = {
      simulation_id: simId,
      status: result.status || 'completed',
      started_at: startTime,
      completed_at: new Date().toISOString(),
      config: config,
      summary: {
        total_cycles: result.summary?.total_cycles || 0,
        elapsed_ms: result.summary?.elapsed_ms || 0,
        total_fare: result.total_fare || 0
      },
      cache_stats: {
        l1: result.cache_stats?.l1 || { accesses: 0, hits: 0, misses: 0, hit_ratio: 0 },
        l2: result.cache_stats?.l2 || { accesses: 0, hits: 0, misses: 0, hit_ratio: 0 },
        l3: result.cache_stats?.l3 || { accesses: 0, hits: 0, misses: 0, hit_ratio: 0 },
        amat: result.cache_stats?.amat || 0
      },
      vm_stats: {
        tlb_hits: result.vm_stats?.tlb_hits || 0,
        tlb_misses: result.vm_stats?.tlb_misses || 0,
        page_faults: result.vm_stats?.page_faults || 0,
        page_walks: result.vm_stats?.page_walks || 0,
        tlb_hit_ratio: result.vm_stats?.tlb_hit_ratio || 0
      },
      fare_breakdown: result.fare_breakdown || {},
      ieee754_stats: result.ieee754_stats || result.ieee754 || {},
      io_stats: result.io_stats || {},
      workload_config: config.workload || {},
      workload_comparisons: result.workload_comparisons || [],
      raw_result: result
    };

    fileManager.persistSimulation(simId, output);

    return result;
  } catch (error) {
    return {
      simulation_id: simId,
      status: 'failed',
      started_at: startTime,
      completed_at: new Date().toISOString(),
      error: error.message,
      config: config
    };
  } finally {
    fileManager.cleanupSimulationDir(simDir);
  }
}

async function executeExecutable(configPath, simId) {
  return new Promise((resolve, reject) => {
    const proc = spawn(EXECUTABLE_PATH, ['--file', configPath], {
      timeout: EXECUTION_TIMEOUT,
      cwd: path.dirname(EXECUTABLE_PATH)
    });

    let stdout = '';
    let stderr = '';
    let stdoutExceeded = false;
    let stderrExceeded = false;

    proc.stdout.on('data', (data) => {
      if (!stdoutExceeded) {
        stdout += data.toString();
        if (stdout.length > MAX_OUTPUT_SIZE) {
          stdoutExceeded = true;
          proc.kill();
          reject(new Error('Process output exceeded maximum size limit'));
        }
      }
    });

    proc.stderr.on('data', (data) => {
      if (!stderrExceeded) {
        stderr += data.toString();
        if (stderr.length > MAX_OUTPUT_SIZE) {
          stderrExceeded = true;
          proc.kill();
          reject(new Error('Process stderr exceeded maximum size limit'));
        }
      }
    });

    proc.on('close', (code) => {
      if (stdoutExceeded || stderrExceeded) {
        return; // Already handled
      }

      if (code === 0 && stdout.trim()) {
        try {
          // C++ outputs info messages to stdout mixed with JSON
          // Find the JSON object in the output
          const lines = stdout.trim().split('\n');
          let jsonResult = null;
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              jsonResult = JSON.parse(trimmed);
              break;
            }
          }
          if (jsonResult) {
            resolve(jsonResult);
          } else {
            reject(new Error('No valid JSON found in output'));
          }
        } catch (parseError) {
          reject(new Error(`Failed to parse output: ${parseError.message}`));
        }
      } else {
        reject(new Error(stderr || `Process exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Process error: ${err.message}`));
    });

    proc.on('exit', (code, signal) => {
      if (signal) {
        // Process was killed (timeout or output limit)
        if (!stdoutExceeded && !stderrExceeded) {
          reject(new Error(`Process killed by signal: ${signal}`));
        }
      }
    });
  });
}

function flattenCacheLevel(level) {
  if (!level) return { accesses: 0, hits: 0, misses: 0, hit_ratio: 0 };
  return {
    accesses: level.accesses || 0,
    hits: level.hits || 0,
    misses: level.misses || 0,
    hit_ratio: level.hit_ratio !== undefined ? level.hit_ratio : 0
  };
}

async function runSimulationWithArgs(config) {
  const simId = `sim_${Date.now()}_${uuidv4().slice(0, 8)}`;
  const startTime = new Date().toISOString();

  const simDir = fileManager.createSimulationDir(simId);

  let result;
  try {
    result = await executeExecutable(fileManager.writeConfigFile(simDir, config), simId);

    const output = {
      simulation_id: simId,
      status: result.status || 'completed',
      started_at: startTime,
      completed_at: new Date().toISOString(),
      config: config,
      summary: {
        total_cycles: result.summary?.total_cycles || 0,
        elapsed_ms: result.summary?.elapsed_ms || 0,
        total_fare: result.total_fare || 0
      },
      cache_stats: {
        l1: result.cache_stats?.l1 || { accesses: 0, hits: 0, misses: 0, hit_ratio: 0 },
        l2: result.cache_stats?.l2 || { accesses: 0, hits: 0, misses: 0, hit_ratio: 0 },
        l3: result.cache_stats?.l3 || { accesses: 0, hits: 0, misses: 0, hit_ratio: 0 },
        amat: result.cache_stats?.amat || 0
      },
      vm_stats: {
        tlb_hits: result.vm_stats?.tlb_hits || 0,
        tlb_misses: result.vm_stats?.tlb_misses || 0,
        page_faults: result.vm_stats?.page_faults || 0,
        page_walks: result.vm_stats?.page_walks || 0,
        page_replacements: result.vm_stats?.page_replacements || 0,
        tlb_hit_ratio: result.vm_stats?.tlb_hit_ratio || 0
      },
      fare_breakdown: result.fare_breakdown || {},
      ieee754_stats: result.ieee754_stats || result.ieee754 || {},
      io_stats: result.io_stats || {},
      workload_config: config.workload || {},
      workload_comparisons: result.workload_comparisons || [],
      raw_result: result
    };

    fileManager.persistSimulation(simId, output);

    return { id: simId, result: output };
  } catch (error) {
    return {
      id: simId,
      result: {
        simulation_id: simId,
        status: 'failed',
        started_at: startTime,
        completed_at: new Date().toISOString(),
        error: error.message,
        config: config
      }
    };
  } finally {
    fileManager.cleanupSimulationDir(simDir);
  }
}

async function executeWithArgs(configStr, simId) {
  return new Promise((resolve, reject) => {
    const proc = spawn(EXECUTABLE_PATH, ['--config', configStr], {
      timeout: EXECUTION_TIMEOUT
    });

    let stdout = '';
    let stderr = '';
    let stdoutExceeded = false;
    let stderrExceeded = false;

    proc.stdout.on('data', (data) => {
      if (!stdoutExceeded) {
        stdout += data.toString();
        if (stdout.length > MAX_OUTPUT_SIZE) {
          stdoutExceeded = true;
          proc.kill();
          reject(new Error('Process output exceeded maximum size limit'));
        }
      }
    });

    proc.stderr.on('data', (data) => {
      if (!stderrExceeded) {
        stderr += data.toString();
        if (stderr.length > MAX_OUTPUT_SIZE) {
          stderrExceeded = true;
          proc.kill();
          reject(new Error('Process stderr exceeded maximum size limit'));
        }
      }
    });

    proc.on('close', (code) => {
      if (stdoutExceeded || stderrExceeded) {
        return; // Already handled
      }

      if (code === 0 && stdout.trim()) {
        try {
          // C++ outputs info messages to stdout mixed with JSON
          // Find the JSON object in the output
          const lines = stdout.trim().split('\n');
          let jsonResult = null;
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              jsonResult = JSON.parse(trimmed);
              break;
            }
          }
          if (jsonResult) {
            resolve(jsonResult);
          } else {
            reject(new Error('No valid JSON found in output'));
          }
        } catch (parseError) {
          reject(new Error(`Failed to parse output: ${parseError.message}`));
        }
      } else {
        reject(new Error(stderr || `Process exited with code ${code}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Process error: ${err.message}`));
    });

    proc.on('exit', (code, signal) => {
      if (signal) {
        if (!stdoutExceeded && !stderrExceeded) {
          reject(new Error(`Process killed by signal: ${signal}`));
        }
      }
    });
  });
}

module.exports = {
  runSimulation,
  runSimulationWithArgs,
  executeExecutable,
  EXECUTABLE_PATH
};