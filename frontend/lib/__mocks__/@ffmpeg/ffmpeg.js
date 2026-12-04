export class FFmpeg {
  constructor() {
    this.loaded = false
  }

  on() {}

  async load() {
    this.loaded = true
  }

  async writeFile() {}

  async exec() {}

  async readFile() {
    return new Uint8Array([0])
  }

  async deleteFile() {}
}