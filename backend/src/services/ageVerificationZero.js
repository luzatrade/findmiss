function zeroBuffer(buf) {
  if (buf && Buffer.isBuffer(buf) && buf.length > 0) {
    buf.fill(0);
  }
}

function zeroUint8Array(arr) {
  if (arr && (arr instanceof Uint8Array || arr instanceof Uint8ClampedArray) && arr.length > 0) {
    arr.fill(0);
  }
}

function zeroEmbedding(embedding) {
  if (
    embedding &&
    (embedding instanceof Float32Array || Array.isArray(embedding)) &&
    embedding.length > 0
  ) {
    embedding.fill(0);
  }
}

function zeroBufferList(list) {
  if (!Array.isArray(list)) return;
  for (let i = 0; i < list.length; i += 1) {
    zeroBuffer(list[i]);
    list[i] = null;
  }
}

function zeroEmbeddingList(list) {
  if (!Array.isArray(list)) return;
  for (let i = 0; i < list.length; i += 1) {
    zeroEmbedding(list[i]);
    list[i] = null;
  }
}

module.exports = {
  zeroBuffer,
  zeroUint8Array,
  zeroEmbedding,
  zeroBufferList,
  zeroEmbeddingList,
};