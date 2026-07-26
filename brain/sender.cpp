#include <curl/curl.h>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <iostream>
#include <unistd.h>
#include <cstdlib> // needed for getenv, in case it's not already included

std::string getCollectorUrl() {
    const char* url = std::getenv("COLLECTOR_URL");
    return url ? std::string(url) : "http://localhost:3000/metrics";
}

// --- straight from Trackit, unchanged ---
std::vector<std::vector<long long>> cpu()
{
    std::vector<std::vector<long long>> stats;
    std::ifstream file("/proc/stat");
    std::string line;

    while (getline(file, line))
    {
        if (line.rfind("cpu", 0) == 0)
        {
            std::stringstream ss(line);
            std::string word;
            long long user, nice, system, idle;
            ss >> word >> user >> nice >> system >> idle;
            long long active = user + nice + system;
            long long total = active + idle;
            stats.push_back({active, total});
        }
        else break;
    }
    return stats;
}

void systemusage(std::vector<std::string>& mem)
{
    std::ifstream file("/proc/meminfo");
    std::string line;
    long long memavl, tmem;
    bool flag1 = false, flag2 = false;

    while (getline(file, line))
    {
        if (line.find("MemTotal") != std::string::npos)
        {
            std::string word, unit;
            std::stringstream ss(line);
            ss >> word >> tmem >> unit;
            flag1 = true;
            mem.push_back(std::to_string((double)tmem / (1024.0 * 1024.0)));
        }
        if (line.find("MemAvailable") != std::string::npos)
        {
            std::string word, unit;
            std::stringstream ss(line);
            ss >> word >> memavl >> unit;
            flag2 = true;
            mem.push_back(std::to_string((double)memavl / (1024.0 * 1024.0)));
        }
        if (flag1 && flag2)
        {
            mem.push_back(std::to_string((tmem - memavl) / (1024.0 * 1024.0)));
            break;
        }
    }
}

// --- networking, unchanged from earlier ---
std::string getEnvOr(const char* key, const std::string& fallback) {
    const char* val = std::getenv(key);
    return val ? std::string(val) : fallback;
}

std::string buildJson(const std::string& hostName, float cpu, float mem) {
    return "{\"host\":\"" + hostName + "\",\"cpu\":" + std::to_string(cpu) +
           ",\"mem\":" + std::to_string(mem) + "}";
}

void sendMetrics(const std::string& jsonBody) {
    CURL* curl = curl_easy_init();
    if (!curl) { std::cerr << "curl init failed\n"; return; }

    std::string url = getEnvOr("COLLECTOR_URL", "http://localhost:3000/metrics");
    curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, jsonBody.c_str());

    struct curl_slist* headers = NULL;
    headers = curl_slist_append(headers, "Content-Type: application/json");
    std::string authHeader = "x-agent-key: " + getEnvOr("AGENT_KEY", "dev-secret-key");
    headers = curl_slist_append(headers, authHeader.c_str());
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);

    CURLcode res = curl_easy_perform(curl);
    if (res != CURLE_OK)
        std::cerr << "send failed: " << curl_easy_strerror(res) << "\n";
    else
        std::cout << "sent: " << jsonBody << "\n";

    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);
}

int main() {
    std::string agentName = getEnvOr("AGENT_NAME", "trackit-agent");
    std::vector<std::vector<long long>> prev;

    while (true) {
        auto curr = cpu();
        float cpu_usage = 0.0f;
        if (!prev.empty()) {
            long long da = curr[0][0] - prev[0][0];
            long long dt = curr[0][1] - prev[0][1];
            if (dt > 0) cpu_usage = (float)da / dt;
        }
        prev = curr;

        std::vector<std::string> mem;
        systemusage(mem);
        float totalGB = std::stof(mem[0]);
        float avlGB = std::stof(mem[1]);
        float memUsedMB = (totalGB - avlGB) * 1024.0f;

        sendMetrics(buildJson(agentName, cpu_usage * 100.0f, memUsedMB));
        sleep(2);
    }
}