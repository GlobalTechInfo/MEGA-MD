#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <cstdint>
#include <cmath>
#include <cstring>
#include <iomanip>

using namespace std;

using Bytes = vector<uint8_t>;

static Bytes pad(const Bytes& msg, bool bigEndian) {
    Bytes m = msg;
    uint64_t bitLen = (uint64_t)m.size() * 8;
    m.push_back(0x80);
    while (m.size() % 64 != 56) m.push_back(0);
    if (bigEndian) {
        for (int i = 7; i >= 0; --i) m.push_back((bitLen >> (i * 8)) & 0xFF);
    } else {
        for (int i = 0; i < 8; ++i) m.push_back((bitLen >> (i * 8)) & 0xFF);
    }
    return m;
}

static string hexOut(const Bytes& bytes) {
    static const char* digits = "0123456789abcdef";
    string out;
    for (uint8_t b : bytes) {
        out += digits[b >> 4];
        out += digits[b & 0xF];
    }
    return out;
}

static uint32_t rotl(uint32_t x, int n) {
    return (x << n) | (x >> (32 - n));
}

// ── CRC32 ─────────────────────────────────────────────────────
static string crc32hex(const Bytes& msg) {
    uint32_t c = 0xFFFFFFFFu;
    for (uint8_t b : msg) {
        c ^= b;
        for (int k = 0; k < 8; ++k) c = (c & 1) ? 0xEDB88320u ^ (c >> 1) : c >> 1;
    }
    c ^= 0xFFFFFFFFu;
    stringstream ss;
    ss << hex << setw(8) << setfill('0') << c;
    return ss.str();
}

// ── MD5 ──────────────────────────────────────────────────────
static string md5hex(const Bytes& msg) {
    uint32_t a0 = 0x67452301u, b0 = 0xefcdab89u, c0 = 0x98badcfeu, d0 = 0x10325476u;
    Bytes m = pad(msg, false);
    static const int s[64] = {
        7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
        5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
        4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
        6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
    };
    uint32_t K[64];
    for (int i = 0; i < 64; ++i) K[i] = (uint32_t)(uint64_t)floor(fabs(sin(i + 1.0)) * 4294967296.0);
    for (size_t off = 0; off < m.size(); off += 64) {
        uint32_t M[16];
        for (int i = 0; i < 16; ++i)
            M[i] = (uint32_t)m[off + i * 4] | ((uint32_t)m[off + i * 4 + 1] << 8) | ((uint32_t)m[off + i * 4 + 2] << 16) | ((uint32_t)m[off + i * 4 + 3] << 24);
        uint32_t A = a0, B = b0, C = c0, D = d0;
        for (int i = 0; i < 64; ++i) {
            uint32_t F;
            int g;
            if (i < 16) { F = (B & C) | (~B & D); g = i; }
            else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
            else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
            else { F = C ^ (B | ~D); g = (7 * i) % 16; }
            F = F + A + K[i] + M[g];
            A = D;
            D = C;
            C = B;
            B = B + rotl(F, s[i]);
        }
        a0 += A; b0 += B; c0 += C; d0 += D;
    }
    Bytes out;
    for (uint32_t v : {a0, b0, c0, d0})
        for (int i = 0; i < 4; ++i) out.push_back((v >> (i * 8)) & 0xFF);
    return hexOut(out);
}

// ── SHA1 ─────────────────────────────────────────────────────
static string sha1hex(const Bytes& msg) {
    uint32_t h0 = 0x67452301u, h1 = 0xEFCDAB89u, h2 = 0x98BADCFEu, h3 = 0x10325476u, h4 = 0xC3D2E1F0u;
    Bytes m = pad(msg, true);
    for (size_t off = 0; off < m.size(); off += 64) {
        uint32_t w[80];
        for (int i = 0; i < 16; ++i)
            w[i] = ((uint32_t)m[off + i * 4] << 24) | ((uint32_t)m[off + i * 4 + 1] << 16) | ((uint32_t)m[off + i * 4 + 2] << 8) | (uint32_t)m[off + i * 4 + 3];
        for (int i = 16; i < 80; ++i) w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
        uint32_t a = h0, b = h1, c = h2, d = h3, e = h4;
        for (int i = 0; i < 80; ++i) {
            uint32_t f, k;
            if (i < 20) { f = (b & c) | (~b & d); k = 0x5A827999u; }
            else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1u; }
            else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDCu; }
            else { f = b ^ c ^ d; k = 0xCA62C1D6u; }
            uint32_t tmp = rotl(a, 5) + f + e + k + w[i];
            e = d; d = c; c = rotl(b, 30); b = a; a = tmp;
        }
        h0 += a; h1 += b; h2 += c; h3 += d; h4 += e;
    }
    Bytes out;
    for (uint32_t v : {h0, h1, h2, h3, h4})
        for (int i = 3; i >= 0; --i) out.push_back((v >> (i * 8)) & 0xFF);
    return hexOut(out);
}

// ── SHA256 ───────────────────────────────────────────────────
static string sha256hex(const Bytes& msg) {
    static const uint32_t K[64] = {
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    };
    uint32_t h[8] = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};
    Bytes m = pad(msg, true);
    for (size_t off = 0; off < m.size(); off += 64) {
        uint32_t w[64];
        for (int i = 0; i < 16; ++i)
            w[i] = ((uint32_t)m[off + i * 4] << 24) | ((uint32_t)m[off + i * 4 + 1] << 16) | ((uint32_t)m[off + i * 4 + 2] << 8) | (uint32_t)m[off + i * 4 + 3];
        for (int i = 16; i < 64; ++i) {
            uint32_t s0 = rotl(w[i - 15], 25) ^ rotl(w[i - 15], 14) ^ (w[i - 15] >> 3);
            uint32_t s1 = rotl(w[i - 2], 15) ^ rotl(w[i - 2], 13) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16] + s0 + w[i - 7] + s1;
        }
        uint32_t a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
        for (int i = 0; i < 64; ++i) {
            uint32_t S1 = rotl(e, 26) ^ rotl(e, 21) ^ rotl(e, 7);
            uint32_t ch = (e & f) ^ (~e & g);
            uint32_t t1 = hh + S1 + ch + K[i] + w[i];
            uint32_t S0 = rotl(a, 30) ^ rotl(a, 19) ^ rotl(a, 10);
            uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
            uint32_t t2 = S0 + maj;
            hh = g; g = f; f = e; e = d + t1; d = c; c = b; b = a; a = t1 + t2;
        }
        h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
    }
    Bytes out;
    for (uint32_t v : h)
        for (int i = 3; i >= 0; --i) out.push_back((v >> (i * 8)) & 0xFF);
    return hexOut(out);
}

int main(int argc, char** argv) {
    if (argc < 3) {
        cerr << "usage: hash <md5|sha1|sha256|crc32> <text>\n       hash <algo> --file <path>" << endl;
        return 2;
    }
    string algo = argv[1];
    Bytes data;
    if (string(argv[2]) == "--file") {
        if (argc < 4) {
            cerr << "missing file path" << endl;
            return 2;
        }
        ifstream in(argv[3], ios::binary);
        if (!in) {
            cerr << "cannot open file: " << argv[3] << endl;
            return 2;
        }
        data.assign(istreambuf_iterator<char>(in), istreambuf_iterator<char>());
    } else {
        string text = argv[2];
        for (int i = 3; i < argc; ++i) text += string(" ") + argv[i];
        data.assign(text.begin(), text.end());
    }
    if (algo == "md5") cout << md5hex(data) << endl;
    else if (algo == "sha1") cout << sha1hex(data) << endl;
    else if (algo == "sha256") cout << sha256hex(data) << endl;
    else if (algo == "crc32") cout << crc32hex(data) << endl;
    else {
        cerr << "unknown algorithm: " << algo << endl;
        return 2;
    }
    return 0;
}
