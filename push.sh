#!/bin/bash
TOKEN=SEU_TOKEN_AQUI
REMOTE=https://dede336:$TOKEN@github.com/dede336/OMEGA.git

echo "Configurando usuario..."
git config user.email "dede336@users.noreply.github.com"
git config user.name "dede336"

echo "Criando branch limpa..."
git checkout --orphan clean-branch
git add -A
git commit -m "OMEGA DX10 - commit inicial"

echo "Enviando para GitHub (sem force)..."
git push $REMOTE clean-branch:main

echo "Limpando..."
git checkout main 2>/dev/null || true
git branch -D clean-branch 2>/dev/null || true

echo "Concluido!"
