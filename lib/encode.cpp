#include <iostream>
#include <fstream>
#include <string>
#include <vector>
#include <cstdint>
#include <cstring>
#include <cctype>
#include <stdexcept>

using namespace std;

static const char* B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
static const char* B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

static string hexEnc(const string& in) {
    static const char* d = "0123456789abcdef";
    string out;
    for (unsigned char c : in) {
        out += d[c >> 4];
        out += d[c & 0xF];
    }
    return out;
}

static string hexDec(const string& in) {
    string out;
    int hi = -1;
    for (char c : in) {
        int v;
        if (c >= '0' && c <= '9') v = c - '0';
        else if (c >= 'a' && c <= 'f') v = c - 'a' + 10;
        else if (c >= 'A' && c <= 'F') v = c - 'A' + 10;
        else continue;
        if (hi < 0) hi = v;
        else {
            out += (char)((hi << 4) | v);
            hi = -1;
        }
    }
    return out;
}

static string b32Enc(const string& in) {
    string out;
    uint32_t buf = 0;
    int bits = 0;
    for (unsigned char c : in) {
        buf = (buf << 8) | c;
        bits += 8;
        while (bits >= 5) {
            out += B32[(buf >> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) out += B32[(buf << (5 - bits)) & 31];
    while (out.size() % 8) out += '=';
    return out;
}

static string b32Dec(const string& in) {
    string out;
    uint32_t buf = 0;
    int bits = 0;
    for (char c : in) {
        if (c == '=') break;
        const char* p = c ? strchr(B32, toupper(c)) : nullptr;
        if (!p) continue;
        buf = (buf << 5) | (uint32_t)(p - B32);
        bits += 5;
        if (bits >= 8) {
            out += (char)((buf >> (bits - 8)) & 0xFF);
            bits -= 8;
        }
    }
    return out;
}

static string b58Enc(const string& in) {
    vector<uint8_t> bytes(in.begin(), in.end());
    int zeros = 0;
    while (zeros < (int)bytes.size() && bytes[zeros] == 0) ++zeros;
    vector<uint8_t> digits;
    for (size_t i = zeros; i < bytes.size(); ++i) {
        int carry = bytes[i];
        for (auto& d : digits) {
            carry += 256 * d;
            d = carry % 58;
            carry /= 58;
        }
        while (carry) {
            digits.push_back(carry % 58);
            carry /= 58;
        }
    }
    string out(zeros, '1');
    for (auto it = digits.rbegin(); it != digits.rend(); ++it) out += B58[*it];
    return out;
}

static string b58Dec(const string& in) {
    int zeros = 0;
    while (zeros < (int)in.size() && in[zeros] == '1') ++zeros;
    vector<uint8_t> bytes;
    for (size_t i = zeros; i < in.size(); ++i) {
        const char* p = strchr(B58, in[i]);
        if (!p) continue;
        int carry = (int)(p - B58);
        for (auto& b : bytes) {
            carry += 58 * b;
            b = carry & 0xFF;
            carry >>= 8;
        }
        while (carry) {
            bytes.push_back(carry & 0xFF);
            carry >>= 8;
        }
    }
    string out(zeros, '\0');
    for (auto it = bytes.rbegin(); it != bytes.rend(); ++it) out += (char)*it;
    return out;
}

static string a85Enc(const string& in) {
    string out;
    size_t i = 0;
    for (; i + 4 <= in.size(); i += 4) {
        uint32_t v = ((uint32_t)(uint8_t)in[i] << 24) | ((uint32_t)(uint8_t)in[i + 1] << 16) | ((uint32_t)(uint8_t)in[i + 2] << 8) | (uint32_t)(uint8_t)in[i + 3];
        if (v == 0) {
            out += 'z';
            continue;
        }
        char chunk[5];
        for (int j = 4; j >= 0; --j) {
            chunk[j] = (char)(v % 85 + 33);
            v /= 85;
        }
        out.append(chunk, 5);
    }
    size_t rem = in.size() - i;
    if (rem) {
        uint32_t v = 0;
        for (size_t j = 0; j < 4; ++j) v = (v << 8) | (j < rem ? (uint8_t)in[i + j] : 0);
        char chunk[5];
        for (int j = 4; j >= 0; --j) {
            chunk[j] = (char)(v % 85 + 33);
            v /= 85;
        }
        out.append(chunk, rem + 1);
    }
    return out;
}

static string a85Dec(const string& in) {
    string out;
    uint32_t v = 0;
    int count = 0;
    for (char c : in) {
        if (c == 'z' && count == 0) {
            out += string(4, '\0');
            continue;
        }
        if (c < 33 || c > 117) {
            if (c == ' ' || c == '\n' || c == '\r' || c == '\t') continue;
            throw runtime_error("invalid base85 character");
        }
        v = v * 85 + (c - 33);
        if (++count == 5) {
            for (int j = 3; j >= 0; --j) out += (char)((v >> (j * 8)) & 0xFF);
            v = 0;
            count = 0;
        }
    }
    if (count) {
        for (int j = count; j < 5; ++j) v = v * 85 + 84;
        for (int j = 3; j >= 5 - count; --j) out += (char)((v >> (j * 8)) & 0xFF);
    }
    return out;
}

int main(int argc, char** argv) {
    if (argc < 4) {
        cerr << "usage: encode <base32|base58|base85|hex> <encode|decode> <text>\n       encode <scheme> <encode|decode> --file <path>" << endl;
        return 2;
    }
    string scheme = argv[1], mode = argv[2], input;
    if (string(argv[3]) == "--file") {
        if (argc < 5) {
            cerr << "missing file path" << endl;
            return 2;
        }
        ifstream in(argv[4], ios::binary);
        if (!in) {
            cerr << "cannot open file: " << argv[4] << endl;
            return 2;
        }
        input.assign(istreambuf_iterator<char>(in), istreambuf_iterator<char>());
    } else {
        input = argv[3];
        for (int i = 4; i < argc; ++i) input += string(" ") + argv[i];
    }
    bool encode = mode == "encode";
    try {
        if (scheme == "hex") cout << (encode ? hexEnc(input) : hexDec(input)) << endl;
        else if (scheme == "base32") cout << (encode ? b32Enc(input) : b32Dec(input)) << endl;
        else if (scheme == "base58") cout << (encode ? b58Enc(input) : b58Dec(input)) << endl;
        else if (scheme == "base85") cout << (encode ? a85Enc(input) : a85Dec(input)) << endl;
        else {
            cerr << "unknown scheme: " << scheme << endl;
            return 2;
        }
    } catch (const exception& e) {
        cerr << e.what() << endl;
        return 1;
    }
    return 0;
}
