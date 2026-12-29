---
title: Mini Database Engine
title_zh: C++ 轻量级关系型数据库引擎
repo_name: Mini-Database
date: 2018-10-18
category: Systems & DB
category_zh: 系统与数据库
language: C++
languages:
  C++: 100
tags:
  - C++
  - Database
  - B+ Tree
  - SQL
  - Storage Engine
pinned: true
position: 8
stars: 11
forks: 3
status: Open Source
status_zh: 开源项目
image: /static/img/projects/mini-database.jpg
source: https://github.com/yangjufo/Mini-Database
excerpt: Single-user relational database engine written from scratch in C++, featuring a SQL interpreter, B+ Tree index manager, LRU buffer pool, and binary storage.
excerpt_zh: 使用 C++ 从零实现的单用户关系型数据库引擎，包含 SQL 解释器、B+ 树索引管理、缓冲池替换算法与二进制持久化存储。
highlights:
  - End-to-end layered DBMS architecture from SQL parsing down to binary disk blocks
  - Custom B+ Tree Index Manager supporting fast point and range lookups
  - Buffer Manager with block caching and page replacement policy
---

## Overview

**Mini-Database** is a relational database management system built from scratch in **C++**. It implements the complete vertical stack of a database engine and supports core SQL statements including `CREATE TABLE`, `CREATE INDEX`, `DROP`, `INSERT`, `DELETE`, and `SELECT`.

![Mini-Database layered system architecture](https://raw.githubusercontent.com/yangjufo/Mini-Database/master/readme/architecture.png)

## System Components

- **Interpreter**: Interactive command loop performing lexical, grammar, and semantic validation on incoming SQL statements.
- **API Layer**: Coordinates execution plans by querying schema metadata from the Catalog Manager and dispatching operations to the Record and Index Managers.
- **Catalog Manager**: Persists table, column attribute, and index definitions in structured XML metadata files.
- **Record Manager**: Manages binary table data files, record insertion/deletion, and conditional tuple scans.
- **Index Manager**: Implements a **B+ Tree** index structure for accelerated key lookups.
- **Buffer Manager**: Caches fixed-size disk blocks in memory, tracks dirty pages, and runs block replacement algorithms to minimize disk I/O.
