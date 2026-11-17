#pragma once

#include <string>
#include <iostream>

namespace railcore {

enum class LogLevel { DEBUG, INFO, WARNING, ERROR };

class Logger {
public:
    explicit Logger(const std::string& name = "Logger") : name_(name) {}

    void info(const std::string& msg) { log("INFO", msg); }
    void warning(const std::string& msg) { log("WARN", msg); }
    void error(const std::string& msg) { log("ERROR", msg); }
    void debug(const std::string& msg) { log("DEBUG", msg); }

private:
    void log(const char* level, const std::string& msg) {
        std::cerr << "[" << level << "] " << name_ << ": " << msg << std::endl;
    }

    std::string name_;
};

} // namespace railcore