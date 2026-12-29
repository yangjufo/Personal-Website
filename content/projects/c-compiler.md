---
title: Simple C Compiler
title_zh: 基于 JavaCC 的 C 语言子集编译器
repo_name: C-Compiler
date: 2017-07-01
category: Systems & DB
category_zh: 系统与数据库
language: Java
languages:
  Java: 91.4
  HTML: 8.6
tags:
  - Java
  - JavaCC
  - Compiler
  - IR
pinned: false
position: 12
stars: 0
forks: 0
status: Open Source
status_zh: 开源项目
image: /static/img/projects/c-compiler.jpg
source: https://github.com/yangjufo/C-Compiler
excerpt: Front-end compiler for a C language subset built with Java and JavaCC/JJTree, generating abstract syntax trees, symbol tables, and intermediate representation (IR).
excerpt_zh: 基于 Java 与 JavaCC / JJTree 实现的 C 语言子集前端编译器，完整实现词法语法分析、抽象语法树构建、符号表输出与中间代码生成。
highlights:
  - Complete grammar specification authored in JJTree / JavaCC (`LoveC.jjt`)
  - Structured symbol table generation (`symtab/`) and semantic type checking
  - Intermediate Representation (`ir/`) emission for downstream code generation
---

## Overview

A clean educational **C-subset compiler** implemented in **Java** using **JavaCC** and **JJTree**. It translates C-like source programs through lexical analysis, syntax tree construction, symbol table resolution, and intermediate representation (IR) generation.

## Project Structure

- `src/` — Compiler front-end source code, AST nodes, and JavaCC grammar (`LoveC.jjt`)
- `test/` — Sample C-subset programs for validation
- `symtab/` — Generated symbol table outputs
- `ir/` — Generated intermediate representation code

## Build Pipeline

```bash
# Generate AST tree builder and Java parser from JJTree/JavaCC grammar
jjtree LoveC.jjt
javacc LoveC.jj
```
