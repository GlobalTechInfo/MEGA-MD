#include <iostream>
#include <fstream>
#include <string>
#include <vector>
#include <algorithm>
#include <cstdlib>
#include <stdexcept>

using namespace std;

static vector<string> readLines(const string& path) {
    ifstream in(path, ios::binary);
    if (!in) throw runtime_error("cannot open file: " + path);
    vector<string> lines;
    string line;
    while (getline(in, line)) lines.push_back(line);
    return lines;
}

struct Edit {
    char type;
    string line;
};

static vector<Edit> myers(const vector<string>& a, const vector<string>& b) {
    const int n = (int)a.size(), m = (int)b.size(), maxd = n + m, off = maxd;
    if (maxd == 0) return {};
    vector<int> v(2 * maxd + 1, 0);
    vector<vector<int>> trace;
    bool done = false;
    for (int d = 0; d <= maxd && !done; ++d) {
        trace.push_back(v);
        for (int k = -d; k <= d; k += 2) {
            int x = (k == -d || (k != d && v[off + k - 1] < v[off + k + 1])) ? v[off + k + 1] : v[off + k - 1] + 1;
            int y = x - k;
            while (x < n && y < m && a[x] == b[y]) { ++x; ++y; }
            v[off + k] = x;
            if (x >= n && y >= m) { done = true; break; }
        }
    }
    vector<Edit> edits;
    int x = n, y = m;
    for (int d = (int)trace.size() - 1; d >= 0; --d) {
        const vector<int>& pv = trace[d];
        int k = x - y;
        int prevK = (k == -d || (k != d && pv[off + k - 1] < pv[off + k + 1])) ? k + 1 : k - 1;
        int prevX = pv[off + prevK];
        int prevY = prevX - prevK;
        while (x > prevX && y > prevY) {
            edits.push_back({'=', a[x - 1]});
            --x;
            --y;
        }
        if (d > 0) {
            if (x == prevX) edits.push_back({'+', b[y - 1]});
            else edits.push_back({'-', a[x - 1]});
        }
        x = prevX;
        y = prevY;
    }
    reverse(edits.begin(), edits.end());
    return edits;
}

int main(int argc, char** argv) {
    if (argc < 3) {
        cerr << "usage: diff <fileA> <fileB> [context]" << endl;
        return 2;
    }
    int context = argc > 3 ? max(0, atoi(argv[3])) : 3;
    vector<string> a, b;
    try {
        a = readLines(argv[1]);
        b = readLines(argv[2]);
    } catch (const exception& e) {
        cerr << e.what() << endl;
        return 2;
    }
    vector<Edit> edits = myers(a, b);
    const int n = (int)edits.size();
    vector<int> lineA(n), lineB(n);
    {
        int la = 1, lb = 1;
        for (int j = 0; j < n; ++j) {
            lineA[j] = la;
            lineB[j] = lb;
            if (edits[j].type != '+') ++la;
            if (edits[j].type != '-') ++lb;
        }
    }
    vector<pair<int, int>> hunks;
    for (int j = 0; j < n; ++j) {
        if (edits[j].type == '=') continue;
        int s = max(0, j - context), e = min(n - 1, j + context);
        if (!hunks.empty() && s <= hunks.back().second + 1) hunks.back().second = max(hunks.back().second, e);
        else hunks.push_back({s, e});
    }
    if (hunks.empty()) {
        cout << "no differences" << endl;
        return 0;
    }
    for (auto& [s, e] : hunks) {
        int aLen = 0, bLen = 0;
        for (int j = s; j <= e; ++j) {
            if (edits[j].type != '+') ++aLen;
            if (edits[j].type != '-') ++bLen;
        }
        int aStart = aLen ? lineA[s] : lineA[s] - 1;
        int bStart = bLen ? lineB[s] : lineB[s] - 1;
        cout << "@@ -" << aStart << "," << aLen << " +" << bStart << "," << bLen << " @@" << endl;
        for (int j = s; j <= e; ++j) {
            cout << edits[j].type << edits[j].line << endl;
        }
    }
    return 0;
}
