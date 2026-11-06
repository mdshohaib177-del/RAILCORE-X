# RAILCORE X - Makefile for Windows/MinGW
# Computer Organization and Architecture Lab Project

CXX = C:\MinGW\bin\g++.exe
CXXFLAGS = -std=c++17 -Wall -Wextra -O2 -I. -Iinclude
INCLUDES = -I. -Iinclude

# Source files
SRCS = src/main.cpp \
       src/core/simulation_engine.cpp \
       src/core/config_manager.cpp \
       src/core/logger.cpp

OBJS = src/main.o src/core/simulation_engine.o src/core/config_manager.o src/core/logger.o
TARGET = railcore_sim.exe

.PHONY: all clean test run debug

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CXX) $(CXXFLAGS) -o $@ $^

src/main.o: src/main.cpp
	$(CXX) $(CXXFLAGS) -c -o $@ $<

src/core/simulation_engine.o: src/core/simulation_engine.cpp src/core/simulation_engine.h
	$(CXX) $(CXXFLAGS) -c -o $@ $<

src/core/config_manager.o: src/core/config_manager.cpp src/core/config_manager.h
	$(CXX) $(CXXFLAGS) -c -o $@ $<

src/core/logger.o: src/core/logger.cpp src/core/logger.h
	$(CXX) $(CXXFLAGS) -c -o $@ $<

test: $(TARGET)
	@echo Running self-test...
	.\$(TARGET) --test

run: $(TARGET)
	.\$(TARGET) --test

debug: CXXFLAGS += -g -DDEBUG
debug: clean $(TARGET)

clean:
	-del /Q *.o 2>nul
	-del /Q src\*.o 2>nul
	-del /Q src\core\*.o 2>nul
	-del /Q $(TARGET) 2>nul