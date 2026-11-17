const fs = require('fs');
const path = require('path');
const os = require('os');

const TEMP_BASE = process.env.RAILCORE_TEMP_BASE || path.join(os.tmpdir(), 'railcore_x_sims');

function ensureTempDir() {
  if (!fs.existsSync(TEMP_BASE)) {
    fs.mkdirSync(TEMP_BASE, { recursive: true });
  }
}

function createSimulationDir(simId) {
  ensureTempDir();
  const simDir = path.join(TEMP_BASE, simId);
  fs.mkdirSync(simDir, { recursive: true });
  return simDir;
}

function writeConfigFile(simDir, config) {
  const configPath = path.join(simDir, 'config.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
  return configPath;
}

function writeOutputFile(simDir, output) {
  const outputPath = path.join(simDir, 'result.json');
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf8');
  return outputPath;
}

function readOutputFile(simDir) {
  const outputPath = path.join(simDir, 'result.json');
  if (fs.existsSync(outputPath)) {
    return JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  }
  return null;
}

function exists(dir, file) {
  return fs.existsSync(path.join(dir, file));
}

function getExecutablePath() {
  const possiblePaths = [
    path.join(__dirname, '..', '..', 'build', 'railcore_sim.exe'),
    path.join(__dirname, '..', '..', 'build', 'Debug', 'railcore_sim.exe'),
    path.join(__dirname, '..', '..', 'build', 'Release', 'railcore_sim.exe'),
    'railcore_sim.exe'
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return fs.realpathSync(p);
    }
  }
  return 'railcore_sim.exe';
}

function cleanupSimulationDir(simDir) {
  if (fs.existsSync(simDir)) {
    fs.rmSync(simDir, { recursive: true, force: true });
  }
}

function getHistoryDir() {
  ensureTempDir();
  const historyDir = path.join(TEMP_BASE, 'history');
  fs.mkdirSync(historyDir, { recursive: true });
  return historyDir;
}

function persistSimulation(simId, result) {
  const historyDir = getHistoryDir();
  const historyPath = path.join(historyDir, `${simId}.json`);
  fs.writeFileSync(historyPath, JSON.stringify(result, null, 2), 'utf8');
  return historyPath;
}

function loadHistoricalSimulation(simId) {
  const historyDir = getHistoryDir();
  const historyPath = path.join(historyDir, `${simId}.json`);
  if (fs.existsSync(historyPath)) {
    return JSON.parse(fs.readFileSync(historyPath, 'utf8'));
  }
  return null;
}

function listHistoricalSimulations() {
  const historyDir = getHistoryDir();
  if (!fs.existsSync(historyDir)) return [];

  const files = fs.readdirSync(historyDir);
  return files
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const data = JSON.parse(fs.readFileSync(path.join(historyDir, f), 'utf8'));
      return {
        id: f.replace('.json', ''),
        status: data.status,
        started_at: data.started_at,
        completed_at: data.completed_at,
        workload: data.workload_config?.pattern || 'unknown',
        total_cycles: data.summary?.total_cycles || 0,
        total_fare: data.summary?.total_fare || 0
      };
    });
}

module.exports = {
  createSimulationDir,
  writeConfigFile,
  writeOutputFile,
  readOutputFile,
  exists,
  getExecutablePath,
  cleanupSimulationDir,
  persistSimulation,
  loadHistoricalSimulation,
  listHistoricalSimulations,
  TEMP_BASE
};