cmake_minimum_required(VERSION 3.16)
project(RAILCORE_X VERSION 2.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

# Compiler flags for Windows
if(MSVC)
    add_compile_options(/W4 /WX)
else()
    add_compile_options(-Wall -Wextra -Wpedantic)
endif()

# Include directories
include_directories(${CMAKE_SOURCE_DIR}/include)
include_directories(${CMAKE_SOURCE_DIR}/src)

# ============================================================================
# Core library - Phase 1 working simulation engine
# ============================================================================
add_library(railcore_core STATIC
    src/core/simulation_engine.cpp
    src/core/config_manager.cpp
    src/core/logger.cpp
    src/cache/cache_hierarchy.cpp
    src/memory/virtual_memory.cpp
    src/workload/ticketing_workload.cpp
)

target_include_directories(railcore_core PUBLIC
    ${CMAKE_SOURCE_DIR}/src
)

# ============================================================================
# Modular architecture headers (Phase 2+)
# These are header-only interfaces for future implementation
# ============================================================================

# Common types and interfaces
set(COMMON_HEADERS
    src/common/types.h
    src/common/address.h
    src/common/simulation_result.h
)

# Cache module interface
set(CACHE_HEADERS
    src/cache/cache_block.h
    src/cache/cache_config.h
    src/cache/cache_level.h
    src/cache/cache_set.h
    src/cache/cache_hierarchy.h
)

# Policies module interface
set(POLICIES_HEADERS
    src/policies/replacement_policy.h
)

# Memory module interface
set(MEMORY_HEADERS
    src/memory/memory_config.h
)

# IEEE754 module interface
set(IEEE754_HEADERS
    src/ieee754/ieee754.h
)

# I/O module interface
set(IO_HEADERS
    src/io_interface/io_config.h
    src/io_interface/device.h
    src/io_interface/io_module.h
)

# Workload module interface
set(WORKLOAD_HEADERS
    src/workload/workload_config.h
    src/workload/ticketing_workload.h
    src/workload/generator.h
)

# Create a combined interface library for modular architecture
add_library(railcore_interfaces INTERFACE)
target_include_directories(railcore_interfaces INTERFACE
    ${CMAKE_SOURCE_DIR}/src
)

# ============================================================================
# Executables
# ============================================================================

# Main simulation executable
add_executable(railcore_sim src/main.cpp)
target_link_libraries(railcore_sim PRIVATE railcore_core)

# ============================================================================
# Testing
# ============================================================================
option(BUILD_TESTS "Build tests" ON)
if(BUILD_TESTS)
    enable_testing()

    # Architecture validation tests
    add_executable(test_architecture tests/cpp/test_architecture.cpp)
    target_link_libraries(test_architecture PRIVATE railcore_core)

    # Algorithm unit tests
    add_executable(test_algorithms tests/cpp/test_algorithms.cpp)
    target_link_libraries(test_algorithms PRIVATE railcore_core)

    # Integration tests
    add_executable(test_integration tests/cpp/test_integration.cpp)
    target_link_libraries(test_integration PRIVATE railcore_core)

    # Cache hierarchy tests
    add_executable(test_cache_hierarchy tests/cpp/test_cache_hierarchy.cpp)
    target_link_libraries(test_cache_hierarchy PRIVATE railcore_core)

    # Virtual Memory tests
    add_executable(test_virtual_memory tests/cpp/test_virtual_memory.cpp)
    target_link_libraries(test_virtual_memory PRIVATE railcore_core)

    # IEEE 754 Floating-Point Intelligence Engine tests
    add_executable(test_ieee754 tests/cpp/test_ieee754.cpp)
    target_link_libraries(test_ieee754 PRIVATE railcore_core)

    # I/O System Simulation Engine tests
    add_executable(test_io tests/cpp/test_io.cpp)
    target_link_libraries(test_io PRIVATE railcore_core)

    # Phase 6 Ticketing Workload tests
    add_executable(test_ticketing_workload tests/cpp/test_ticketing_workload.cpp)
    target_link_libraries(test_ticketing_workload PRIVATE railcore_core)

    add_test(NAME ArchitectureTests COMMAND test_architecture)
    add_test(NAME AlgorithmTests COMMAND test_algorithms)
    add_test(NAME IntegrationTests COMMAND test_integration)
    add_test(NAME CacheHierarchyTests COMMAND test_cache_hierarchy)
    add_test(NAME VirtualMemoryTests COMMAND test_virtual_memory)
    add_test(NAME IEEE754Tests COMMAND test_ieee754)
    add_test(NAME IOTests COMMAND test_io)
    add_test(NAME TicketingWorkloadTests COMMAND test_ticketing_workload)
endif()

# ============================================================================
# Installation
# ============================================================================
install(TARGETS railcore_sim RUNTIME DESTINATION bin)
install(FILES ${COMMON_HEADERS} DESTINATION include/railcore/common)
install(FILES ${CACHE_HEADERS} DESTINATION include/railcore/cache)
install(FILES ${POLICIES_HEADERS} DESTINATION include/railcore/policies)
install(FILES ${MEMORY_HEADERS} DESTINATION include/railcore/memory)
install(FILES ${IO_HEADERS} DESTINATION include/railcore/io_interface)
install(FILES ${WORKLOAD_HEADERS} DESTINATION include/railcore/workload)