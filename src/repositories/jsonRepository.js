const fs = require('fs/promises');
const path = require('path');

class JsonRepository {
  constructor(fileName, fallbackValue) {
    this.filePath = path.join(process.cwd(), 'data', fileName);
    this.fallbackValue = fallbackValue;
  }

  async read() {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      return JSON.parse(raw);
    } catch (error) {
      if (error.code === 'ENOENT') {
        return this.fallbackValue;
      }
      throw error;
    }
  }

  async write(data) {
    await fs.writeFile(this.filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    return data;
  }
}

module.exports = JsonRepository;
