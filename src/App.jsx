import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from "react";
import { ChevronUp, ChevronDown, ChevronRight, ChevronLeft, X, BarChart3, Sun, Moon, Calendar, Plus, Minus, RefreshCw, LogOut, Lock, Layers, Trash2, Users, Settings, Sparkles, Target, LayoutDashboard, Lightbulb, Package, FlaskConical, Check, ExternalLink, Puzzle, PackageCheck, GripVertical, ChartGantt, Inbox, Undo2 } from "lucide-react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, LabelList, ReferenceLine } from "recharts";
import storage from "./lib/storage";
import { roadmapStore, diffRoadmap, isEmptyDiff, summarizeRoadmap, emptyRoadmap, applyEpicOverrides, mergeCustomEpics } from "./lib/roadmap-store";
import { jiraApi } from "./lib/jira-client";
import { BOARDS, boardOf, byStatusBackToFront, statusRank } from "./lib/status-order";
import { isBacklogItem, isSellerStoryOrSpike, isSpike, deliveryTargets, startWeekFor } from "./lib/seller-backlog";
import { layoutFeatureRows } from "./lib/delivery-layout";
import { comparePriority, mergePriority, reorderKeys } from "./lib/delivery-priority";
import { QUEUE_STATUS_MAP, planQueueAutomation } from "./lib/status-queue";
import { FUNNEL_STAGES, KR_ACTIVE_STATUSES, KR_DONE_STATUSES, epicHealth, funnel, krHealth, krProgress, mondayOf, objectiveHealth, quarterTimeline, recentDeliveries, scheduleEnd, stageOf, withoutKr } from "./lib/director";
import { barGeometry, buildOkrGantt } from "./lib/okr-gantt";
import { buildEpicHeader } from "./lib/epic-header";
import { applyOrder, moveTarget } from "./lib/reorder";
import { NO_LINK, buildOkrLanes, matchesOkrFilter, okrCoverage, okrOf } from "./lib/okr-link";
import { AuthProvider, useAuth } from "./lib/auth-context";
import { DEFAULT_WS, currentWorkspaceId, isDefaultWorkspace, switchWorkspace } from "./lib/workspace";

const EPICS_SEED_INITIAL = [{"key": "SELLER-256", "project": "STL Seller", "type": "Epic", "summary": "Vincular calculadora com Produtos", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "07/08/2026 15:06:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-255", "project": "STL Seller", "type": "Epic", "summary": "[Shopee] Gerador de anúncios", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "07/08/2026 14:29:05", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-250", "project": "STL Seller", "type": "Epic", "summary": "Cancelamento do Oferta/Seller", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 08:53:47", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-249", "project": "STL Seller", "type": "Epic", "summary": "Calculadora na Flix", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "04/08/2026 14:02:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Testar uma prévia da calculadora de preços do STLSeller direto na página do modelo na STLFLIX, usando o cálculo como gatilho de ativação cross-produto no momento da descoberta."}, {"key": "SELLER-248", "project": "STL Seller", "type": "Epic", "summary": "Calculadora na IA", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "04/08/2026 14:02:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-200", "project": "STL Seller", "type": "Epic", "summary": "[v2] Produtos", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": null, "created": "29/07/2026 20:19:26", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-199", "project": "STL Seller", "type": "Epic", "summary": "[v2] Pedidos", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": null, "created": "29/07/2026 20:18:17", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-194", "project": "STL Seller", "type": "Epic", "summary": "Publicar anúncio no Mercado Livre", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": null, "created": "28/07/2026 11:34:58", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-189", "project": "STL Seller", "type": "Epic", "summary": "Dados (Amplitude e Clarity)", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": null, "created": "28/07/2026 09:42:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-188", "project": "STL Seller", "type": "Epic", "summary": "Integração Amazon", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "28/07/2026 09:41:49", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-158", "project": "STL Seller", "type": "Epic", "summary": "Cálculos para modelos em resina", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "16/07/2026 15:56:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Avaliar uma calculadora de resina indicada pelo time de pesquisa, com estrutura de custo diferente da calculadora atual."}, {"key": "SELLER-155", "project": "STL Seller", "type": "Epic", "summary": "[v2] Calculadora", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": null, "created": "16/07/2026 15:50:08", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Evoluir a calculadora de preços para guardar impressoras/filamentos/custos reutilizáveis, suportar Pix e ajudar o maker a decidir se vale anunciar — reduzindo o retrabalho de recomeçar cada cálculo do zero."}, {"key": "SELLER-154", "project": "STL Seller", "type": "Epic", "summary": "[v2] Finder", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Produto", "stage": null, "tipo": "Inovação", "parent": null, "created": "16/07/2026 15:49:13", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-153", "project": "STL Seller", "type": "Epic", "summary": "[v2] Gerador de anúncios", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em refinamento Técnico", "stage": "Análise técnica", "tipo": "Inovação", "parent": null, "created": "16/07/2026 15:47:22", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-152", "project": "STL Seller", "type": "Epic", "summary": "[Shopee] Postagem de anúncio", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "16/07/2026 15:45:12", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Criar prompts de IA para gerar automaticamente títulos e descrições de anúncios da Shopee, seguindo as boas práticas de SEO e os limites de caracteres da plataforma."}, {"key": "SELLER-88", "project": "STL Seller", "type": "Epic", "summary": "Global", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "28/06/2026 21:59:13", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-48", "project": "STL Seller", "type": "Epic", "summary": "Seller", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "27/05/2026 14:15:10", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-46", "project": "STL Seller", "type": "Epic", "summary": "Cobrança de créditos STLSeller", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": null, "created": "20/05/2026 14:57:03", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-42", "project": "STL Seller", "type": "Epic", "summary": "[Seller] Calculadora", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "20/05/2026 10:27:14", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-29", "project": "STL Seller", "type": "Epic", "summary": "Finder", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "11/05/2026 13:07:07", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-14", "project": "STL Seller", "type": "Epic", "summary": "[Seller] Pedidos", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "07/05/2026 17:29:12", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "SELLER-11", "project": "STL Seller", "type": "Epic", "summary": "Produtos", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "04/05/2026 11:32:10", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Instrumentar a tela de Estoque no Amplitude (acessos, filtros, alertas de ruptura, exportação, detalhe de produto) para medir engajamento e embasar decisões de evolução."}, {"key": "SELLER-10", "project": "STL Seller", "type": "Epic", "summary": "Avaliador de anúncios", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "21/04/2026 10:28:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Criar um avaliador de anúncios do Mercado Livre que analisa qualidade e performance de um anúncio e recomenda melhorias, começando pelo orgânico e podendo evoluir para Product Ads."}, {"key": "SELLER-8", "project": "STL Seller", "type": "Epic", "summary": "[IA] My Ads: Geração de Anúncios com IA", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "16/04/2026 11:22:45", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "LOJA-60", "project": "STL Loja", "type": "Epic", "summary": "Atualização Loja", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": null, "created": "04/08/2026 14:08:43", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "LOJA-34", "project": "STL Loja", "type": "Epic", "summary": "Automatizar sincronização de planos entre WooCommerce e Backend (STLFLIX/STLAI)", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em refinamento Técnico", "stage": "Análise técnica", "tipo": "Melhoria", "parent": null, "created": "25/06/2026 14:27:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Automatizar o cadastro de planos no Backend (STLFLIX/STLAI) direto pelo WooCommerce via API, eliminando o cadastro manual duplicado que hoje deixa clientes sem acesso quando é esquecido."}, {"key": "LOJA-6", "project": "STL Loja", "type": "Epic", "summary": "Reestruturação da Loja STLFLIX", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "17/03/2026 11:17:35", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "IA-264", "project": "STL IA", "type": "Epic", "summary": "[IA] Barra de pesquisa", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": null, "created": "05/08/2026 15:36:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "IA-156", "project": "STL IA", "type": "Epic", "summary": "Padronização e tradução de campos e modais de filtros para 2D dos customizadores STLAI", "assignee": null, "reporter": "silvana souza", "developer": null, "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Melhoria", "parent": null, "created": "25/05/2026 14:49:30", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "High", "resumo": "Padronizar o layout dos modais de filtros entre os customizadores da STLAI e garantir que todos os textos respeitem o idioma selecionado pelo usuário."}, {"key": "IA-144", "project": "STL IA", "type": "Epic", "summary": "Workbench STLAI: criação de modelos 3D por imagem e edição integrada com Tools", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Em design", "stage": "Em design", "tipo": "Inovação", "parent": null, "created": "19/05/2026 16:10:21", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "High", "resumo": "Evoluir a seção Tools da STLAI para uma Workbench, começando por gerar modelos 3D a partir de fotos/texto (Image to 3D V1) e permitir editar o resultado nas ferramentas existentes."}, {"key": "IA-129", "project": "STL IA", "type": "Epic", "summary": "Multi-Color: Filtro modelos coloridos", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": null, "created": "21/04/2026 10:57:35", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "IA-112", "project": "STL IA", "type": "Epic", "summary": "Padronização da experiência e arquitetura dos customizadores (STLAI)", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Produto", "stage": null, "tipo": "Inovação", "parent": null, "created": "22/04/2026 11:26:54", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Padronizar a experiência e a arquitetura dos customizadores da STLAI para resolver inconsistência de UX, retrabalho de desenvolvimento e dependência de devs específicos entre os lançamentos."}, {"key": "IA-89", "project": "STL IA", "type": "Epic", "summary": "Análise de comportamento dos usuários nos customizadores", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Produto", "stage": null, "tipo": "Sustentação", "parent": null, "created": "17/04/2026 17:51:19", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "High", "resumo": "Instrumentar o funil de uso dos customizadores da STLAI (2D→3D, erros, satisfação) para entender onde os usuários desistem e o que diferencia quem ativa de quem cancela."}, {"key": "IA-70", "project": "STL IA", "type": "Epic", "summary": "Multi-Color: Exportação colorida para Bambu e Orca", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "14/04/2026 15:20:34", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Highest", "resumo": "Permitir gerar e exportar modelos 3D já coloridos da STLAI prontos para Bambu Studio e Orca, sem precisar de pós-processamento manual em ferramentas externas."}, {"key": "IA-21", "project": "STL IA", "type": "Epic", "summary": "Gerar modelo com qualidade realista superior", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "12/03/2026 15:19:59", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "FLIX-352", "project": "STLFLIX", "type": "Epic", "summary": "Projeto Evolt", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "05/08/2026 12:00:23", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Ideia trazida pelo Lincoln para Portugal: cupom gratuito seguido de uma VSL logo na entrada para converter o usuário em outra assinatura."}, {"key": "FLIX-305", "project": "STLFLIX", "type": "Epic", "summary": "[Flix] Ecossistema", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Produto", "stage": null, "tipo": "Inovação", "parent": null, "created": "27/07/2026 09:20:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "FLIX-283", "project": "STLFLIX", "type": "Epic", "summary": "Flix em Espanhol", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em rollout", "stage": "Em rollout", "tipo": "Inovação", "parent": null, "created": "20/07/2026 09:47:20", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": true, "priority": "Medium", "resumo": "Adicionar espanhol (LatAm) como terceiro idioma da plataforma, reaproveitando a infraestrutura de i18n já construída para PT-BR."}, {"key": "FLIX-257", "project": "STLFLIX", "type": "Epic", "summary": "[AR] MercadoPago", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em refinamento Técnico", "stage": "Análise técnica", "tipo": "Melhoria", "parent": null, "created": "13/07/2026 10:59:50", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "FLIX-168", "project": "STLFLIX", "type": "Epic", "summary": "[Explore] Novos Filtros", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "15/06/2026 11:43:03", "dataInicio": null, "dataConcl": "24/07/2026", "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "FLIX-142", "project": "STLFLIX", "type": "Epic", "summary": "Lote especial", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/06/2026 10:48:09", "dataInicio": null, "dataConcl": "24/07/2026", "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "FLIX-3", "project": "STLFLIX", "type": "Epic", "summary": "[Flix em PT-BR] 01 - Infraestrutura de Idioma", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "10/03/2026 10:25:38", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": true, "priority": "Medium", "resumo": "Criar a base técnica de multi-idioma da STLFlix, começando por PT-BR, com detecção automática, seletor manual e fallback para inglês."}, {"key": "BACK-52", "project": "Backoffice", "type": "Epic", "summary": "Integração ARCA MP", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "07/08/2026 15:02:07", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "BACK-51", "project": "Backoffice", "type": "Epic", "summary": "Novos Headers", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": null, "created": "06/08/2026 10:24:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "BACK-50", "project": "Backoffice", "type": "Epic", "summary": "[v2] Onboarding GetDemo", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": null, "created": "06/08/2026 09:41:56", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "BACK-46", "project": "Backoffice", "type": "Epic", "summary": "GetDemo", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em rollout", "stage": "Em rollout", "tipo": "Inovação", "parent": null, "created": "15/06/2026 10:44:41", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "BACK-45", "project": "Backoffice", "type": "Epic", "summary": "Onboarding", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "18/06/2026 10:35:33", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}, {"key": "BACK-35", "project": "Backoffice", "type": "Epic", "summary": "[V1] Backoffice seller", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Produto", "stage": null, "tipo": "Sustentação", "parent": null, "created": "23/07/2026 10:20:34", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Dar ao time de suporte uma ferramenta interna com autonomia e rastreabilidade para ações de conta do STLSeller (senha, crédito, assinatura), com log de auditoria e visibilidade das integrações de marketplace."}, {"key": "BACK-2", "project": "Backoffice", "type": "Epic", "summary": "Melhorias no Model Shop", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/03/2026 16:01:40", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": "Evoluir o backoffice do Model Shop para reduzir trabalho manual no cadastro/publicação de produtos, começando por suportar arquivos grandes para produtos de resina e cosplay."}, {"key": "ACADEMY-45", "project": "STL Academy", "type": "Epic", "summary": "Ambiente novo (Cursos livres, ao vivo, mentorias)", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "05/08/2026 10:13:53", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": true, "priority": "Medium", "resumo": null}];
const TASKS_SEED_INITIAL = [{"key": "SELLER-254", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Criar acesso ao STLSELLER por 1 ano.", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/08/2026 08:44:26", "dataInicio": "07/08/2026", "dataConcl": "07/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-253", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancelar acesso ao seller", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/08/2026 12:42:44", "dataInicio": "06/08/2026", "dataConcl": "06/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-252", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Pedido de alteração do nome de utilizador", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 10:49:30", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-251", "project": "STL Seller", "type": "Story", "summary": "Não descontar os créditos da geração do anuncio", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": "SELLER-46", "created": "05/08/2026 09:48:18", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-247", "project": "STL Seller", "type": "Story", "summary": "Usuário colocar URL do produto de venda do mercado livre", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "SELLER-154", "created": "04/08/2026 14:06:34", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-246", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancelar acesso a STLSELLER", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "04/08/2026 13:04:38", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-245", "project": "STL Seller", "type": "Story", "summary": "Novas Ações no Histórico", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": "SELLER-155", "created": "29/07/2026 18:11:15", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-244", "project": "STL Seller", "type": "Story", "summary": "[MELI] Campos de postagem de anúncio", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "15/06/2026 12:03:31", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-243", "project": "STL Seller", "type": "Story", "summary": "Regra de acúmulo e consumo de créditos de filamento", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "15/07/2026 16:58:08", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-242", "project": "STL Seller", "type": "Story", "summary": "[SELLER] Novo gráfico para a dashboard", "assignee": "João Gonzalez", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "01/07/2026 14:47:07", "dataInicio": null, "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-241", "project": "STL Seller", "type": "Story", "summary": "Tela de pedidos", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-14", "created": "27/05/2026 09:36:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-240", "project": "STL Seller", "type": "Story", "summary": "Alterações calculadora", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "02/06/2026 09:39:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-239", "project": "STL Seller", "type": "Story", "summary": "Alteração histórico de anúncios", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "25/05/2026 12:41:24", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-238", "project": "STL Seller", "type": "Story", "summary": "Tela de Produtos", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-11", "created": "27/05/2026 09:43:06", "dataInicio": null, "dataConcl": "30/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-237", "project": "STL Seller", "type": "Story", "summary": "Requisitos e Melhorias | STLSALES/SELLER", "assignee": "João Crescioni", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "11/05/2026 14:53:34", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-236", "project": "STL Seller", "type": "Story", "summary": "Alterações na tela de login", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "04/07/2026 13:11:02", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-234", "project": "STL Seller", "type": "Story", "summary": "Criar projeto novo no amplitude", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "25/06/2026 10:45:15", "dataInicio": null, "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-233", "project": "STL Seller", "type": "Story", "summary": "Ajuste no dashboard empty states", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": null, "created": "30/07/2026 16:19:48", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-232", "project": "STL Seller", "type": "Story", "summary": "Briefing — painel de custo e lucro (Gestão de Produtos)", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-11", "created": "04/07/2026 13:28:58", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-231", "project": "STL Seller", "type": "Story", "summary": "Comprar créditos avulsos ao zerar o saldo no STLSeller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": null, "status": "Pronta p/ teste", "stage": "Em dev", "tipo": "Melhoria", "parent": "SELLER-46", "created": "29/07/2026 20:37:51", "dataInicio": "05/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-227", "project": "STL Seller", "type": "Story", "summary": "UI - Atualização NAVBAR + Dropdown Cursos AO VIVO", "assignee": "João Gonzalez", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "14/07/2026 13:02:20", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "SELLER-226", "project": "STL Seller", "type": "Story", "summary": "Implementar CLARITY STLSELLER", "assignee": "João Gonzalez", "reporter": "Michel Angelo", "developer": null, "tester": null, "status": "Fila da sprint UX", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": "SELLER-189", "created": "13/07/2026 11:45:51", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-225", "project": "STL Seller", "type": "Story", "summary": "[SELLER] Novo fluxo de geração de anúncio", "assignee": "João Gonzalez", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "01/07/2026 13:28:36", "dataInicio": null, "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-223", "project": "STL Seller", "type": "Story", "summary": "Postar anúncios mercado livre", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "11/05/2026 12:45:44", "dataInicio": "16/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-221", "project": "STL Seller", "type": "Story", "summary": "Priorizar a geração de anúncio", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "21/05/2026 10:36:20", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-220", "project": "STL Seller", "type": "Story", "summary": "Onboarding seller", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Handoff", "stage": "Em produto", "tipo": "Inovação", "parent": null, "created": "02/07/2026 13:34:11", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-219", "project": "STL Seller", "type": "Story", "summary": "Buscador de STLs — briefing", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "04/07/2026 12:57:12", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-218", "project": "STL Seller", "type": "Story", "summary": "[SELLER] Página de de benefícios/tudo que a pessoa recebe no Aniversário", "assignee": "João Crescioni", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "03/07/2026 14:45:38", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "SELLER-217", "project": "STL Seller", "type": "Story", "summary": "Nova nova calculadora", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "29/06/2026 09:24:39", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-216", "project": "STL Seller", "type": "Story", "summary": "Nova calculadora", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "25/06/2026 09:32:59", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-215", "project": "STL Seller", "type": "Story", "summary": "Alterações Postagem de anúncios", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "28/06/2026 15:09:23", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-214", "project": "STL Seller", "type": "Story", "summary": "Histórico calculadora", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "25/06/2026 09:33:08", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-213", "project": "STL Seller", "type": "Story", "summary": "Alterações Gerador de anuncios versão 4.9", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "02/07/2026 15:11:41", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-212", "project": "STL Seller", "type": "Spike", "summary": "Duplicidade de expiração de planos na oferta STLFLIX 4 Anos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "03/08/2026 13:29:55", "dataInicio": "04/08/2026", "dataConcl": "06/08/2026", "intercom": true, "epic": false, "priority": "Medium"}, {"key": "SELLER-211", "project": "STL Seller", "type": "Story", "summary": "(SSO) Redirecionamento logado Seller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": null, "created": "03/08/2026 11:05:03", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-210", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancelar acesso ao SELLER", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Aguardado suporte", "stage": "Análise técnica", "tipo": null, "parent": null, "created": "03/08/2026 09:00:48", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-209", "project": "STL Seller", "type": "Task", "summary": "Acesso vitalicio", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "30/07/2026 13:30:53", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-208", "project": "STL Seller", "type": "Bug", "summary": "[Intercom] ML Está reconhecendo vídeos feito pela IA", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "30/07/2026 13:18:02", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-207", "project": "STL Seller", "type": "Task", "summary": "Consultas seller", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "SELLER-189", "created": "30/07/2026 10:36:03", "dataInicio": "30/07/2026", "dataConcl": "04/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-206", "project": "STL Seller", "type": "Story", "summary": "Vincular calculadora com produtos da IA", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "SELLER-248", "created": "29/07/2026 21:15:16", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-205", "project": "STL Seller", "type": "Story", "summary": "Vincular Calculadora com produtos da Flix", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "SELLER-249", "created": "29/07/2026 21:15:04", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-204", "project": "STL Seller", "type": "Story", "summary": "Eventos Pedidos", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": "SELLER-189", "created": "29/07/2026 21:14:37", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-203", "project": "STL Seller", "type": "Story", "summary": "Eventos Produtos", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": "SELLER-189", "created": "29/07/2026 21:14:32", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-202", "project": "STL Seller", "type": "Story", "summary": "Eventos Configurações", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": "SELLER-189", "created": "29/07/2026 21:14:26", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-201", "project": "STL Seller", "type": "Story", "summary": "Eventos Criar anúncio", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": "SELLER-189", "created": "29/07/2026 21:14:03", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-198", "project": "STL Seller", "type": "Spike", "summary": "[v2] Estoque", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "29/07/2026 20:17:48", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-197", "project": "STL Seller", "type": "Story", "summary": "Passar o Finder na planilha Shopee", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": null, "status": "Code Review", "stage": "Em dev", "tipo": "Sustentação", "parent": "SELLER-154", "created": "29/07/2026 17:14:49", "dataInicio": "04/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-196", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Subscription cancellation - STLESELLER", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "29/07/2026 13:51:50", "dataInicio": "31/07/2026", "dataConcl": "31/07/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-193", "project": "STL Seller", "type": "Story", "summary": "Eventors Calculadora", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-189", "created": "28/07/2026 11:23:17", "dataInicio": "30/07/2026", "dataConcl": "04/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-192", "project": "STL Seller", "type": "Story", "summary": "Eventos Gerador de anúncios", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-189", "created": "28/07/2026 11:21:36", "dataInicio": "04/08/2026", "dataConcl": "05/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-191", "project": "STL Seller", "type": "Story", "summary": "Eventos de acesso Seller (Login, Logout, Account Created)", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-189", "created": "28/07/2026 10:19:35", "dataInicio": "30/07/2026", "dataConcl": "04/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-187", "project": "STL Seller", "type": "Story", "summary": "[Seller] Nova Header STLFlix", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": "Inovação", "parent": "BACK-51", "created": "27/07/2026 09:23:04", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-186", "project": "STL Seller", "type": "Task", "summary": "Passar o finder na planilha do México", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "24/07/2026 15:19:02", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-185", "project": "STL Seller", "type": "Task", "summary": "Retirar os produtos de arquivos STL do ETSY", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": "SELLER-154", "created": "24/07/2026 15:18:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-184", "project": "STL Seller", "type": "Story", "summary": "Passar os finder na planilha do mexico", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Inovação", "parent": "SELLER-154", "created": "24/07/2026 15:18:10", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-183", "project": "STL Seller", "type": "Story", "summary": "Gatilho de cobrança de créditos", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Inovação", "parent": "SELLER-46", "created": "24/07/2026 15:07:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-182", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancelamento STLSELLER", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "24/07/2026 11:32:04", "dataInicio": "27/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-181", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancelar no acesso ao SELLER", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "24/07/2026 09:45:32", "dataInicio": "24/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-180", "project": "STL Seller", "type": "Task", "summary": "[Intercom] cancelar acesso ao STL Seller", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/07/2026 16:09:07", "dataInicio": "24/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-179", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cliente realizou a assinatura vitalicia da STLSELLER e IA vitalícia e não recebu cupons de descontos.", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/07/2026 15:45:31", "dataInicio": "23/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-178", "project": "STL Seller", "type": "Task", "summary": "[Intercom] cancelar acesso ao STL Seller", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/07/2026 15:07:08", "dataInicio": "24/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-177", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cliente efetuou a compra da STLSELLER vitalício e não foi liberado cupons de descontos", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/07/2026 13:27:48", "dataInicio": "23/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-176", "project": "STL Seller", "type": "Bug", "summary": "Produto com descrição diferente da imagem", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "22/07/2026 10:33:12", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "SELLER-175", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancelamento assinatura Seller", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "22/07/2026 08:53:04", "dataInicio": "22/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-174", "project": "STL Seller", "type": "Story", "summary": "[Roas] Adicionar calculo de Roas", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": "SELLER-155", "created": "21/07/2026 15:53:53", "dataInicio": "06/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-173", "project": "STL Seller", "type": "Story", "summary": "Seção: Custos extras", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": "SELLER-155", "created": "21/07/2026 15:53:46", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-172", "project": "STL Seller", "type": "Story", "summary": "[Precificação] adicionar calculo de desconto", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": "SELLER-155", "created": "21/07/2026 15:53:39", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-171", "project": "STL Seller", "type": "Story", "summary": "[Impressão] Biblioteca de impressora e filamentos", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": "SELLER-155", "created": "21/07/2026 15:53:29", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-170", "project": "STL Seller", "type": "Story", "summary": "[Modelo] Anexar o arquivo 3MF do produto ao cálculo", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": "SELLER-155", "created": "21/07/2026 15:53:13", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-169", "project": "STL Seller", "type": "Story", "summary": "Atualização plano anual do aniversário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "21/07/2026 15:50:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-168", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Problema na integração STL Seller e Mercado Livre", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "21/07/2026 14:37:51", "dataInicio": "21/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-167", "project": "STL Seller", "type": "Task", "summary": "[Intercom] SELLER", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "21/07/2026 13:40:29", "dataInicio": "29/07/2026", "dataConcl": "29/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-166", "project": "STL Seller", "type": "Story", "summary": "[Seller] Criar campo para grava erro na Tabela de \"Criar anúncio\"", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": "SELLER-194", "created": "20/07/2026 13:56:39", "dataInicio": "29/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-165", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Erro ao publicar anúncio na plataforma Seller - campo sobrenome obrigatório", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 11:39:34", "dataInicio": "21/07/2026", "dataConcl": "27/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-164", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cupons de desconto da assinatura não aplicados na finalização da compra", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 09:23:44", "dataInicio": "20/07/2026", "dataConcl": "20/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-163", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancelamento de assinatura e reembolso por insatisfação com IA", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 09:12:32", "dataInicio": "22/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-160", "project": "STL Seller", "type": "Story", "summary": "Moeda de exibição", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "João Gonzalez", "status": "Em DEV", "stage": "Em dev", "tipo": "Melhoria", "parent": "SELLER-155", "created": "16/07/2026 15:56:22", "dataInicio": "06/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-157", "project": "STL Seller", "type": "Story", "summary": "Seção: Canal de venda - Pix", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-155", "created": "16/07/2026 15:55:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-156", "project": "STL Seller", "type": "Story", "summary": "Horário da calculadora +24h", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-155", "created": "16/07/2026 15:55:36", "dataInicio": "22/07/2026", "dataConcl": "24/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-151", "project": "STL Seller", "type": "Task", "summary": "[Intercom] STLSeller credits deducted during trial despite livestream assurance", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/07/2026 13:39:14", "dataInicio": "16/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-150", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Erro ao publicar produto no Mercado Livre via STL Seller com campo family_name faltando", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/07/2026 10:20:21", "dataInicio": "16/07/2026", "dataConcl": "16/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-149", "project": "STL Seller", "type": "Story", "summary": "[Intercom] Lista limitada de impressoras", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-155", "created": "15/07/2026 19:00:54", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-148", "project": "STL Seller", "type": "Story", "summary": "[Intercom] Multiple issues reported on new seller system including language mix and missing features", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": "Inovação", "parent": null, "created": "15/07/2026 17:37:55", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-147", "project": "STL Seller", "type": "Task", "summary": "Lógica de Cupons de Filamento - SELLER", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "15/07/2026 09:55:31", "dataInicio": "15/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "SELLER-146", "project": "STL Seller", "type": "Task", "summary": "[Seller] Erro ao resetar senha", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "14/07/2026 15:46:13", "dataInicio": "14/07/2026", "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-145", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Erro ao resetar senha na plataforma STL Seller", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "14/07/2026 14:15:07", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-144", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Solicitação de estorno da assinatura do plano aniversário", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "14/07/2026 13:18:07", "dataInicio": "20/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-143", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Erro no link para redefinição de senha e acesso ao seller.stlflix", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "14/07/2026 10:37:34", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-142", "project": "STL Seller", "type": "Task", "summary": "SSO no Seller", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": "SELLER-48", "created": "14/07/2026 09:44:18", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-141", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Solicitação de alteração de conta Mercado Livre para CNPJ no pacote de aniversário STLFlix", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 14:52:27", "dataInicio": "14/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-140", "project": "STL Seller", "type": "Story", "summary": "Atualizações de segurança", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "13/07/2026 14:50:50", "dataInicio": "13/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-139", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Solicitação de cancelamento de assinatura do pacote de aniversário", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 11:43:13", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-138", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Cancellation Request for Order HP0550511388", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 11:02:37", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-137", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Solicitação de cancelamento e reembolso por insatisfação com conteúdo", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 10:19:12", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-136", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Erro ao conectar conta Shopee e sugestão para STL Seller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 15:28:40", "dataInicio": "10/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-135", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Erro ao conectar loja Shopee no seller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 15:14:51", "dataInicio": "10/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "SELLER-134", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Unable to Access STLSeller and No Password Reset Email Received", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 14:34:40", "dataInicio": "13/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-133", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Request for STL Seller cancellation and refund due to language and functionality issues", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 14:33:16", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-132", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Solicitação de cancelamento e reembolso da compra da Campanha de Aniversário", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 13:49:42", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-131", "project": "STL Seller", "type": "Bug", "summary": "[Intercom] Erro Ao publicar anuncio", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "SELLER-194", "created": "10/07/2026 13:01:46", "dataInicio": "14/07/2026", "dataConcl": "29/07/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-130", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Dúvida sobre cupons de filamento e acesso ao curso em português no plano global", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 11:11:57", "dataInicio": "10/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-129", "project": "STL Seller", "type": "Task", "summary": "[Idioma] Ajuste de tradução Idioma EN", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 10:48:50", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-128", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Solicitação de cancelamento de plano por cliente Eliana", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 10:09:23", "dataInicio": "10/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-127", "project": "STL Seller", "type": "Task", "summary": "[Intercom] Dúvida sobre acúmulo e validade dos cupons do plano vitalício", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/07/2026 14:30:33", "dataInicio": "09/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "SELLER-126", "project": "STL Seller", "type": "Bug", "summary": "Retenção de turma para alunos existentes que compram o plano de aniversário de 4 anos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "SELLER-48", "created": "09/07/2026 11:28:11", "dataInicio": "09/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-125", "project": "STL Seller", "type": "Story", "summary": "Liberar e-mails em massa", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "09/07/2026 11:25:30", "dataInicio": "13/07/2026", "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-124", "project": "STL Seller", "type": "Story", "summary": "Botão de feedback no header do STLSeller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "09/07/2026 11:07:30", "dataInicio": "09/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-123", "project": "STL Seller", "type": "Story", "summary": "Finder - prioridade makeword", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "08/07/2026 17:46:49", "dataInicio": "10/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-122", "project": "STL Seller", "type": "Story", "summary": "Adicionar tag de beta ao lado da logo", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "08/07/2026 17:41:59", "dataInicio": "08/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-121", "project": "STL Seller", "type": "Story", "summary": "Calculadora em Dolar", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "08/07/2026 17:38:44", "dataInicio": "08/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-120", "project": "STL Seller", "type": "Story", "summary": "Alterações calculadora - Frete Grátis", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "08/07/2026 15:35:55", "dataInicio": "08/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-116", "project": "STL Seller", "type": "Story", "summary": "Calculadora", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "07/07/2026 21:10:23", "dataInicio": "08/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-115", "project": "STL Seller", "type": "Story", "summary": "Buscador de STL", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "07/07/2026 13:28:27", "dataInicio": "08/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-114", "project": "STL Seller", "type": "Story", "summary": "Ajustes calculadora 2", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "07/07/2026 10:16:19", "dataInicio": "07/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-113", "project": "STL Seller", "type": "Task", "summary": "Validação da Jornada de Compra Ponta a Ponta — Todos os Planos Aniversário", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "SELLER-48", "created": "06/07/2026 17:03:36", "dataInicio": "07/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-112", "project": "STL Seller", "type": "Story", "summary": "Ajustes Finder", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "06/07/2026 10:31:09", "dataInicio": "06/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-111", "project": "STL Seller", "type": "Story", "summary": "[Seller] Tela de Login", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "06/07/2026 13:27:26", "dataInicio": "07/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-110", "project": "STL Seller", "type": "Task", "summary": "Retirar Produtos finder", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/07/2026 10:29:35", "dataInicio": "06/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-109", "project": "STL Seller", "type": "Story", "summary": "Alterações calculadora", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "04/07/2026 22:19:46", "dataInicio": "05/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-106", "project": "STL Seller", "type": "Story", "summary": "Investigação da divergência de taxas retornadas pela API do Mercado Livre", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "03/07/2026 16:35:07", "dataInicio": "03/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-105", "project": "STL Seller", "type": "Story", "summary": "Tela de Acesso (Deslogado) do STLSeller", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "04/07/2026 13:00:47", "dataInicio": "07/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-104", "project": "STL Seller", "type": "Story", "summary": "Embed - Assinantes anual - Plataforma Global", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "01/07/2026 15:55:42", "dataInicio": "06/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "SELLER-103", "project": "STL Seller", "type": "Story", "summary": "Embed - Assinantes anual - Plataforma BR", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "01/07/2026 14:45:47", "dataInicio": "06/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "SELLER-102", "project": "STL Seller", "type": "Story", "summary": "[SELLER] Página de de benefícios/tudo que a pessoa recebe no Aniversário 4 anos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "04/07/2026 12:16:37", "dataInicio": "07/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "SELLER-99", "project": "STL Seller", "type": "Story", "summary": "UX alterações Pedidos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-14", "created": "02/07/2026 16:38:31", "dataInicio": "09/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-97", "project": "STL Seller", "type": "Story", "summary": "UX detalhes - Produtos", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-11", "created": "02/07/2026 15:26:10", "dataInicio": "08/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-96", "project": "STL Seller", "type": "Story", "summary": "Detalhes de UX - Dashboard", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "02/07/2026 13:34:55", "dataInicio": "07/07/2026", "dataConcl": "29/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-95", "project": "STL Seller", "type": "Story", "summary": "Vincular calculadora com Produtos", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-155", "created": "30/06/2026 16:49:16", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-94", "project": "STL Seller", "type": "Story", "summary": "Data da criação de anuncio", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "30/06/2026 16:45:50", "dataInicio": "06/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-92", "project": "STL Seller", "type": "Story", "summary": "[Eventos] Home empty states", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "28/06/2026 22:04:28", "dataInicio": "09/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-89", "project": "STL Seller", "type": "Story", "summary": "Seller na versão global", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-88", "created": "28/06/2026 21:59:31", "dataInicio": "07/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-84", "project": "STL Seller", "type": "Story", "summary": "Postagem de anuncio na shopee", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Inovação", "parent": "SELLER-152", "created": "28/06/2026 21:41:09", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-83", "project": "STL Seller", "type": "Story", "summary": "[Finder] Aplicação layout e categorias", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "28/06/2026 21:40:28", "dataInicio": "02/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-82", "project": "STL Seller", "type": "Story", "summary": "Histórico da calculadora BR", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "28/06/2026 21:27:56", "dataInicio": "02/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-81", "project": "STL Seller", "type": "Story", "summary": "Nova Calculadora modelo BR", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "28/06/2026 21:21:23", "dataInicio": "02/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-80", "project": "STL Seller", "type": "Story", "summary": "Integração com Shopee não está trazendo informações de Pedidos e estoque", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "28/06/2026 16:06:06", "dataInicio": "01/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-79", "project": "STL Seller", "type": "Story", "summary": "Passar o finder na planilha da argentina", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-29", "created": "28/06/2026 15:57:19", "dataInicio": "30/06/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-78", "project": "STL Seller", "type": "Story", "summary": "Publicar anúncio no Mercado Livre (PAUSADA)", "assignee": null, "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Inovação", "parent": "SELLER-194", "created": "28/06/2026 14:33:33", "dataInicio": "01/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-77", "project": "STL Seller", "type": "Story", "summary": "Subdomínio e Configuração de Ambiente do STLSeller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "28/06/2026 08:25:48", "dataInicio": "30/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-76", "project": "STL Seller", "type": "Story", "summary": "[GetDemo] Identificação de usuário novo e envio para GetDemo no STLSeller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "BACK-46", "created": "22/06/2026 14:40:19", "dataInicio": "26/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-75", "project": "STL Seller", "type": "Story", "summary": "[Seller] Integração das IAs de Geração de Conteúdo", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "22/06/2026 10:32:35", "dataInicio": "06/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-70", "project": "STL Seller", "type": "Story", "summary": "[Pedidos] Sincronizar pedidos", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-199", "created": "15/06/2026 09:44:55", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-69", "project": "STL Seller", "type": "Story", "summary": "[Produtos] Exportar CSV", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-200", "created": "15/06/2026 09:43:55", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-68", "project": "STL Seller", "type": "Story", "summary": "[Pedidos] Exportar CSV", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-199", "created": "15/06/2026 09:42:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-67", "project": "STL Seller", "type": "Story", "summary": "[Estoque] Filtros avançados", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-200", "created": "15/06/2026 09:41:53", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-66", "project": "STL Seller", "type": "Story", "summary": "[Pedidos] Filtros avançados", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-199", "created": "15/06/2026 09:41:16", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-61", "project": "STL Seller", "type": "Story", "summary": "[Produtos] Sincronizar estoque", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-200", "created": "15/06/2026 09:46:51", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-60", "project": "STL Seller", "type": "Story", "summary": "[Produtos] Ajuste de estoque pela linha do produto", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-200", "created": "15/06/2026 09:46:13", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-59", "project": "STL Seller", "type": "Story", "summary": "[Produtos] Indicadores de alerta de saúde do estoque", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-200", "created": "15/06/2026 09:45:36", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-58", "project": "STL Seller", "type": "Story", "summary": "[Seller] Produtos: Aplicação do Layout", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-11", "created": "13/06/2026 06:18:00", "dataInicio": "15/06/2026", "dataConcl": "04/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-57", "project": "STL Seller", "type": "Story", "summary": "[Seller] Pedidos: Aplicação de layout", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-14", "created": "12/06/2026 17:29:18", "dataInicio": "19/06/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-56", "project": "STL Seller", "type": "Story", "summary": "[Seller] Dashboard consolidado com contas de marketplace conectadas", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "12/06/2026 17:16:55", "dataInicio": "24/06/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-51", "project": "STL Seller", "type": "Story", "summary": "[Seller] Intercom - suporte", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "27/05/2026 14:15:49", "dataInicio": "05/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-50", "project": "STL Seller", "type": "Story", "summary": "GetDemo", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "27/05/2026 14:15:33", "dataInicio": "02/06/2026", "dataConcl": "12/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-49", "project": "STL Seller", "type": "Story", "summary": "[Dashboard]  Eventos", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-48", "created": "27/05/2026 14:15:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-47", "project": "STL Seller", "type": "Story", "summary": "Menu de pedidos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-14", "created": "27/05/2026 09:31:44", "dataInicio": "01/06/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-45", "project": "STL Seller", "type": "Story", "summary": "Geração de vídeo UGC", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-153", "created": "25/05/2026 12:35:07", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-44", "project": "STL Seller", "type": "Story", "summary": "Criação de eventos no Amplitude - Calculadora de Preços", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "20/05/2026 15:00:50", "dataInicio": "05/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-43", "project": "STL Seller", "type": "Story", "summary": "Calculadora de preços", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-42", "created": "20/05/2026 14:58:49", "dataInicio": "26/05/2026", "dataConcl": "01/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-41", "project": "STL Seller", "type": "Story", "summary": "Investigar coleta de visitas por anúncio", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": "SELLER-10", "created": "21/04/2026 10:32:24", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-40", "project": "STL Seller", "type": "Story", "summary": "Investigar Product Ads para fase futura", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": "SELLER-10", "created": "21/04/2026 10:32:56", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-39", "project": "STL Seller", "type": "Story", "summary": "Investigar sinais de qualidade da publicação", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": "SELLER-10", "created": "21/04/2026 10:32:37", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-38", "project": "STL Seller", "type": "Story", "summary": "Investigar coleta de pedidos/vendas", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": "SELLER-10", "created": "21/04/2026 10:32:31", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-37", "project": "STL Seller", "type": "Story", "summary": "Construir MVP do avaliador", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": "SELLER-10", "created": "21/04/2026 10:32:50", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-36", "project": "STL Seller", "type": "Story", "summary": "Definir score inicial do avaliador", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": "SELLER-10", "created": "21/04/2026 10:32:44", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-34", "project": "STL Seller", "type": "Story", "summary": "[Finder] Atualização de UX", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "11/05/2026 16:59:44", "dataInicio": "02/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-33", "project": "STL Seller", "type": "Story", "summary": "[Finder] Integração Etsy", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "11/05/2026 16:47:44", "dataInicio": "18/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-32", "project": "STL Seller", "type": "Story", "summary": "[Finder] Integração Amazon", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": "SELLER-154", "created": "11/05/2026 16:46:21", "dataInicio": "03/06/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-31", "project": "STL Seller", "type": "Story", "summary": "[Finder] Integração Mercado Livre", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "11/05/2026 16:17:56", "dataInicio": "12/05/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-30", "project": "STL Seller", "type": "Story", "summary": "[Finder] Integração Shopee", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "11/05/2026 16:17:06", "dataInicio": "13/07/2026", "dataConcl": "24/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-26", "project": "STL Seller", "type": "Story", "summary": "[Finder] Integração Cuts 3D", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "11/05/2026 13:03:24", "dataInicio": "11/05/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-25", "project": "STL Seller", "type": "Story", "summary": "[Finder] Integração Makeword", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "11/05/2026 13:03:24", "dataInicio": "21/05/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-22", "project": "STL Seller", "type": "Story", "summary": "Modelo de negócios", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-46", "created": "11/05/2026 12:56:15", "dataInicio": "09/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-20", "project": "STL Seller", "type": "Story", "summary": "Publicação de anuncio no mercado livre - após geração do anuncio", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "11/05/2026 12:38:17", "dataInicio": "25/05/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-19", "project": "STL Seller", "type": "Story", "summary": "Fluxo completo: Geração de anúncio", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "11/05/2026 12:32:44", "dataInicio": "12/05/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-15", "project": "STL Seller", "type": "Story", "summary": "[Seller] Home orientada à ativação no primeiro acesso", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "08/05/2026 08:53:20", "dataInicio": "19/06/2026", "dataConcl": "22/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-13", "project": "STL Seller", "type": "Story", "summary": "Menu de Produtos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-11", "created": "04/05/2026 14:27:41", "dataInicio": "01/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-9", "project": "STL Seller", "type": "Story", "summary": "Investigar autenticação (API) com Mercado Livre", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-14", "created": "21/04/2026 10:32:12", "dataInicio": "21/04/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-7", "project": "STL Seller", "type": "Story", "summary": "Retirar a funcionalidade de \"Comprar domínios\" custom da MyStore", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Inovação", "parent": null, "created": "26/04/2026 13:38:16", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-5", "project": "STL Seller", "type": "Story", "summary": "[MyStore] Novo Onboarding", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "SELLER-4", "project": "STL Seller", "type": "Story", "summary": "[MyStore] Novos pontos de ajuda em video", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "SELLER-3", "project": "STL Seller", "type": "Story", "summary": "[MyStore] Nova UI/Temas Lojas usuário", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Inovação", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "SELLER-2", "project": "STL Seller", "type": "Story", "summary": "[MyStore]  Suporte aos domínios customizados", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "SELLER-1", "project": "STL Seller", "type": "Story", "summary": "[MyStore]  Atualização UI Dashboard", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "LOJA-64", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Restaurar cupom na conta do cliente", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 16:12:26", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-63", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Créditos de filamentos não voltaram para o cliente após cancelamento da compra", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 13:50:48", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-62", "project": "STL Loja", "type": "Task", "summary": "[Intercom] restaurar cupons de filamento na conta do cliente", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 13:44:58", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-61", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Restaurar cupons de filamento na conta do cliente", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 11:59:21", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-59", "project": "STL Loja", "type": "Story", "summary": "Reforma Loja STLFLIX", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "22/04/2026 16:13:56", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-58", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Restaurar cupons de filamento na conta do cliente", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "04/08/2026 12:16:30", "dataInicio": "04/08/2026", "dataConcl": "04/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-57", "project": "STL Loja", "type": "Task", "summary": "Retirar modal e banner da loja", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "03/08/2026 17:40:46", "dataInicio": "04/08/2026", "dataConcl": "06/08/2026", "intercom": true, "epic": false, "priority": "Medium"}, {"key": "LOJA-56", "project": "STL Loja", "type": "Story", "summary": "[Intercom] Retorno dos créditos de filamento após cancelamento de pedido.", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Melhoria", "parent": null, "created": "30/07/2026 14:05:08", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-55", "project": "STL Loja", "type": "Story", "summary": "[STLSTORE] Aviso de instabilidade de estoque de filamentos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "24/07/2026 11:55:07", "dataInicio": "24/07/2026", "dataConcl": "24/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-54", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Saldo/extrato de cupons de filamentos não apresenta o valor total", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "22/07/2026 18:45:16", "dataInicio": "28/07/2026", "dataConcl": "28/07/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-52", "project": "STL Loja", "type": "Bug", "summary": "Endereço do Checkout com mais de 60 caracteres", "assignee": "Andre Bisewski", "reporter": "Lucas Melo", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 16:08:34", "dataInicio": "24/07/2026", "dataConcl": "03/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-50", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Créditos de filamentos sumiram e histórico de pedidos vazio", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 09:56:39", "dataInicio": "20/07/2026", "dataConcl": "20/07/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-49", "project": "STL Loja", "type": "Bug", "summary": "[Intercom] Erro na geração do Pix e login no site STLFlix", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "17/07/2026 17:42:01", "dataInicio": "20/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-48", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Saldo de cupons zerado após troca de e-mail na compra do plano de aniversário", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "17/07/2026 13:00:19", "dataInicio": "20/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-47", "project": "STL Loja", "type": "Bug", "summary": "[Intercom] Erro ao tentar finalizar compra - métodos de pagamento indisponíveis", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "15/07/2026 10:27:58", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-46", "project": "STL Loja", "type": "Story", "summary": "Banner nas categorias", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "14/07/2026 14:10:06", "dataInicio": "14/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-45", "project": "STL Loja", "type": "Story", "summary": "Lógica para cupom exclusivo de assinantes do aniversário", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "14/07/2026 13:44:51", "dataInicio": "14/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-44", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Dúvidas sobre promoções e abertura de chamado para cupons de desconto", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 18:12:39", "dataInicio": "14/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-43", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Análise pendente sobre créditos não recebidos e divergência de preços no plano STL Seller", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 18:59:02", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-42", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Inconsistência no saldo total de cupons de filamentos e cota reduzida após compras", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 15:18:22", "dataInicio": "14/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "LOJA-41", "project": "STL Loja", "type": "Bug", "summary": "[Intercom] Cliente sem acesso à STLAI", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/07/2026 09:04:56", "dataInicio": "06/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-40", "project": "STL Loja", "type": "Task", "summary": "[Intercom] White page loading issue on STLFlix platform", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/07/2026 15:58:30", "dataInicio": "03/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-39", "project": "STL Loja", "type": "Story", "summary": "Alterar termos de garantia", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "02/07/2026 12:08:18", "dataInicio": "10/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-38", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Bônus adicionado automaticamente", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/07/2026 11:21:18", "dataInicio": "02/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-37", "project": "STL Loja", "type": "Bug", "summary": "[Intercom] Erro ao finalizar compra e login na plataforma STLAI", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 15:12:27", "dataInicio": "01/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-36", "project": "STL Loja", "type": "Bug", "summary": "[Intercom] No Payment Methods Available for Filament Purchase on STLFLIX", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 15:09:00", "dataInicio": "01/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-35", "project": "STL Loja", "type": "Task", "summary": "[Intercom] Solicitação de reativação de crédito de filamento utilizado em pedido cancelado.", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "29/06/2026 17:23:10", "dataInicio": "30/06/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-33", "project": "STL Loja", "type": "Task", "summary": "Dificuldade de acesso ao STLAI mesmo com assinatura ativa", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/06/2026 13:43:57", "dataInicio": "24/06/2026", "dataConcl": "24/06/2026", "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-32", "project": "STL Loja", "type": "Task", "summary": "Problema de acesso ao STLAI após assinatura do plano combinado", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/06/2026 13:16:44", "dataInicio": "24/06/2026", "dataConcl": "24/06/2026", "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-31", "project": "STL Loja", "type": "Bug", "summary": "Pagamento via boleto não atualizado e erro em valor recorrente do curso", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/06/2026 11:47:46", "dataInicio": "25/06/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-30", "project": "STL Loja", "type": "Task", "summary": "Alterações na loja", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "LOJA-6", "created": "22/06/2026 09:55:43", "dataInicio": "30/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "LOJA-29", "project": "STL Loja", "type": "Bug", "summary": "Erro ao tentar adquirir plano Lifetime na loja STLFlix", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "19/06/2026 09:46:58", "dataInicio": "25/06/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "LOJA-23", "project": "STL Loja", "type": "Incidentes", "summary": "Loja BR Fora do ar", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/06/2026 12:03:10", "dataInicio": "10/06/2026", "dataConcl": "10/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-22", "project": "STL Loja", "type": "Task", "summary": "[LOJA] Mensagem de Senha Incorreta não é exibida", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "03/06/2026 10:20:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-20", "project": "STL Loja", "type": "Task", "summary": "Documentação de Checkout (Interno)", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "05/05/2026 09:57:54", "dataInicio": "05/05/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-19", "project": "STL Loja", "type": "Task", "summary": "Compra por CNPJ não é finalizada devido a exigência do campo \"Empresa\"", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "23/04/2026 16:09:39", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-18", "project": "STL Loja", "type": "Task", "summary": "Entrega não encontrada para Cep do Paraná", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/04/2026 10:05:43", "dataInicio": "24/04/2026", "dataConcl": "12/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-17", "project": "STL Loja", "type": "Story", "summary": "Retirar o botão de \"Cancelar\" da Loja", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "15/04/2026 11:44:44", "dataInicio": "23/04/2026", "dataConcl": "05/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-16", "project": "STL Loja", "type": "Task", "summary": "[Solicitações] Clone – [Integração ASAAS] Instabilidade no Checkout -", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/04/2026 16:59:08", "dataInicio": "09/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "LOJA-15", "project": "STL Loja", "type": "Incidentes", "summary": "[Solicitações] Clone – Erro ao finalizar compra da impressora Bambulab A1 Combo AMS", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/04/2026 11:32:06", "dataInicio": "09/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-14", "project": "STL Loja", "type": "Incidentes", "summary": "[Solicitações] Clone – Pagamento pendente após PIX realizado", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "08/04/2026 17:35:52", "dataInicio": "09/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-13", "project": "STL Loja", "type": "Incidentes", "summary": "[Solicitações] Clone – Pagamento em 10 vezes via boleto não autorizado no site", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "08/04/2026 15:18:48", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-11", "project": "STL Loja", "type": "Story", "summary": "Parametro de URL para compras", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "06/04/2026 11:30:28", "dataInicio": "09/04/2026", "dataConcl": "05/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "LOJA-10", "project": "STL Loja", "type": "Bug", "summary": "[STORE] Erro no Checkout com CEP sem Bairro", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "31/03/2026 14:08:54", "dataInicio": "08/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "LOJA-8", "project": "STL Loja", "type": "Story", "summary": "Atualizar dados de contato no rodapé do Ecommerce", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "30/03/2026 09:56:12", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-7", "project": "STL Loja", "type": "Story", "summary": "[LOJA] Informações de Pedidos", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "LOJA-6", "created": "17/03/2026 11:18:07", "dataInicio": "16/04/2026", "dataConcl": "05/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-5", "project": "STL Loja", "type": "Story", "summary": "Página de venda Impressora - Snapmaker U1", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "16/03/2026 11:50:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-3", "project": "STL Loja", "type": "Bug", "summary": "[STORE - BR] Inconsistência no checkout ao alterar Estado após informar CEP (sem recálculo de endereço)", "assignee": null, "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:25:07", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "LOJA-2", "project": "STL Loja", "type": "Bug", "summary": "[STORE] Login nos Checkout de Pagamento", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:22:04", "dataInicio": "15/04/2026", "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-269", "project": "STL IA", "type": "Story", "summary": "Remover Creators do headers da STLAI", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": "BACK-51", "created": "06/08/2026 11:53:59", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-265", "project": "STL IA", "type": "Story", "summary": "Remover Cupons da plataforma", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": "BACK-51", "created": "06/08/2026 10:30:30", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-263", "project": "STL IA", "type": "Story", "summary": "Adicionar filtro realista para o mini-flexi", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Melhoria", "parent": null, "created": "05/08/2026 14:39:31", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-262", "project": "STL IA", "type": "Task", "summary": "[IA] Criação do Checklist | ENG", "assignee": "Michel Angelo", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-45", "created": "22/06/2026 14:53:13", "dataInicio": null, "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-261", "project": "STL IA", "type": "Task", "summary": "Layered Sculpture - Criar forma de comunicar a finalidade do bloco gerado junto ao modelo nos filtros (prompts) de personagens e rostos (vide vídeo e imagem)", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "23/04/2026 09:22:31", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-260", "project": "STL IA", "type": "Story", "summary": "[IA] Checklist | PT BR", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "BACK-45", "created": "18/06/2026 10:57:52", "dataInicio": null, "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-259", "project": "STL IA", "type": "Story", "summary": "[ Data ] Avaliação (MEDIANA) ativação de usuários", "assignee": "Michel Angelo", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "23/04/2026 11:00:24", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-258", "project": "STL IA", "type": "Story", "summary": "Aumentar a área das fotos do \"make it yours\" and \"Exclusive, unique\". Dependendo do produto não é possível colocar sem fundo e aí as imagens ficam muit pequenas ou até cortadas.", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da sprint UX", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "23/04/2026 09:18:06", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-257", "project": "STL IA", "type": "Story", "summary": "Trazer ações/ botões de salvar e excluir modelos da biblioteca para o card do modelo (fora do menu das bolinhas), a fim de deixar evidente para o usuário as ações de salvamento e exclusão", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "23/04/2026 09:18:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-255", "project": "STL IA", "type": "Story", "summary": "Selo COLOR EXPORT", "assignee": "João Crescioni", "reporter": "silvana souza", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "IA-129", "created": "27/05/2026 18:00:02", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-254", "project": "STL IA", "type": "Story", "summary": "Novas alterações STL SALES Home", "assignee": "João Crescioni", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-8", "created": "05/05/2026 17:47:03", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-252", "project": "STL IA", "type": "Story", "summary": "[STLAI]  Feedbacks e NPS na STLAI", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da sprint UX", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "23/04/2026 09:21:54", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-251", "project": "STL IA", "type": "Story", "summary": "Redesign estratégico da Home STLAI", "assignee": "João Crescioni", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Em design", "stage": "Em design", "tipo": "Melhoria", "parent": "FLIX-305", "created": "29/07/2026 09:28:27", "dataInicio": "29/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-249", "project": "STL IA", "type": "Story", "summary": "Testes Implementação Amplitude", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "23/04/2026 09:21:46", "dataInicio": null, "dataConcl": "23/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-248", "project": "STL IA", "type": "Story", "summary": "[DROP #55] Halloween - quadrinhos", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": "CUSTOM-331", "created": "31/07/2026 16:24:25", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-247", "project": "STL IA", "type": "Story", "summary": "[Drop AI #54] Spooky Faces - Clicker", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": "CUSTOM-148", "created": "31/07/2026 16:23:08", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-246", "project": "STL IA", "type": "Story", "summary": "[Drop AI #53] Cake Toppers & Charms", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Code Review", "stage": "Em dev", "tipo": "Sustentação", "parent": "CUSTOM-292", "created": "31/07/2026 16:21:09", "dataInicio": "03/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-245", "project": "STL IA", "type": "Spike", "summary": "Estudo sobre vinculo de customizadores e modelos/produtos", "assignee": "Jonas Tolentino", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Melhoria", "parent": null, "created": "31/07/2026 10:51:48", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-244", "project": "STL IA", "type": "Bug", "summary": "[Intercom] Login stlai", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "31/07/2026 09:49:30", "dataInicio": "31/07/2026", "dataConcl": "31/07/2026", "intercom": true, "epic": false, "priority": "Highest"}, {"key": "IA-243", "project": "STL IA", "type": "Story", "summary": "[Intercom] Alteração do cartão ser diretamente no site", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Melhoria", "parent": null, "created": "30/07/2026 10:08:37", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "IA-242", "project": "STL IA", "type": "Story", "summary": "Estudar forma de isolarmos os customizadores da STLAI para ambiente dedicado (STRAPI).", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "30/03/2026 13:52:09", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-241", "project": "STL IA", "type": "Story", "summary": "[DROP #52] - Kitcard Box", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Sustentação", "parent": "CUSTOM-337", "created": "27/07/2026 15:24:40", "dataInicio": "27/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-240", "project": "STL IA", "type": "Story", "summary": "[Intercom] Cliente solicita que os arquivos da STLAI, salve em .3mf", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": null, "parent": null, "created": "27/07/2026 09:49:30", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "IA-239", "project": "STL IA", "type": "Story", "summary": "[AI] Nova Header STLAI", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": "BACK-51", "created": "27/07/2026 09:22:08", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-238", "project": "STL IA", "type": "Bug", "summary": "Compra de crédito não disponível", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "24/07/2026 11:09:40", "dataInicio": "24/07/2026", "dataConcl": "24/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-234", "project": "STL IA", "type": "Task", "summary": "[DROP #51] - Victory Cooler integration", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/07/2026 09:06:15", "dataInicio": "23/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-233", "project": "STL IA", "type": "Task", "summary": "REEMBOLSO AI - Gerações de produtos que usam Tripo, durante o período 14/07 à 17/07.", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 13:59:45", "dataInicio": "22/07/2026", "dataConcl": "28/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-232", "project": "STL IA", "type": "Story", "summary": "Varredura de segurança", "assignee": "Caroline Araújo da Silva", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "18/07/2026 14:06:55", "dataInicio": "18/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-229", "project": "STL IA", "type": "Story", "summary": "[DROP #50]  - MiniMe: Fitness", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "17/07/2026 11:53:32", "dataInicio": "17/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-228", "project": "STL IA", "type": "Task", "summary": "[Intercom] Cobrança indevida após cancelamento de assinatura", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "16/07/2026 11:03:12", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-227", "project": "STL IA", "type": "Story", "summary": "Atualizar dados faltantes de drops já lançados", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Melhoria", "parent": null, "created": "15/07/2026 16:58:36", "dataInicio": "07/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-226", "project": "STL IA", "type": "Incidentes", "summary": "Adição de header para alerta -  Instabilidade no processamento dos modelos coloridos gerados pela tripo", "assignee": "Andre Bisewski", "reporter": "silvana souza", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "14/07/2026 16:40:13", "dataInicio": "14/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-225", "project": "STL IA", "type": "Story", "summary": "Implementar filtro lateral de categorias na seção 'All models'", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "13/07/2026 15:18:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-224", "project": "STL IA", "type": "Story", "summary": "[Desk Buddies] geração 2D não está correta. Favor verificar o fluxo", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "13/07/2026 15:07:53", "dataInicio": "13/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-222", "project": "STL IA", "type": "Story", "summary": "[Desk Buddies] Interface quebrada - texto 'Exclusive, unique' sumiu.", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "13/07/2026 14:20:05", "dataInicio": "14/07/2026", "dataConcl": "21/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-221", "project": "STL IA", "type": "Story", "summary": "[QA_Wall Keychain support] Eliminar modal de filtros e trazer todos os filtros para página de adição da foto", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "silvana souza", "status": "Code Review", "stage": "Em dev", "tipo": "Melhoria", "parent": "CUSTOM-60", "created": "13/07/2026 10:27:24", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-220", "project": "STL IA", "type": "Task", "summary": "[QA_Wall Keychain support] Ajustar textos na etapa de seleção dos filtros de acordo com o recomendado abaixo", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "CUSTOM-60", "created": "13/07/2026 10:19:38", "dataInicio": "13/07/2026", "dataConcl": "21/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-218", "project": "STL IA", "type": "Bug", "summary": "[Intercom] Problema com acesso e validação do pacote promocional de aniversário", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/07/2026 14:04:32", "dataInicio": "09/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "IA-217", "project": "STL IA", "type": "Task", "summary": "Integração DROP #49 -Pop-Up Face Hanger / Gancho Surpresa", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/07/2026 10:50:37", "dataInicio": "10/07/2026", "dataConcl": "20/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-216", "project": "STL IA", "type": "Task", "summary": "[Intercom] Problema no acesso às assinaturas após compra do combo Bambulab P2S", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "08/07/2026 12:05:01", "dataInicio": "13/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-215", "project": "STL IA", "type": "Story", "summary": "Criação de CSS ID para o Mini Flexi", "assignee": "Marcelo Augusto", "reporter": "João Crescioni", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "07/07/2026 10:14:07", "dataInicio": "07/07/2026", "dataConcl": "10/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-214", "project": "STL IA", "type": "Bug", "summary": "[Intercom] Erro ao baixar modelo 'button football player'", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/07/2026 13:23:27", "dataInicio": "07/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "IA-213", "project": "STL IA", "type": "Story", "summary": "Desk Buddies_Adicionar modal/warning para o usuário selecionar um filtro de expressão.", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "03/07/2026 18:03:52", "dataInicio": "20/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-212", "project": "STL IA", "type": "Story", "summary": "Desk Buddies_Mesmo inserindo foto de humano e selecionando o filtro, gera o mesmo erro como se tivesse subido foto de animal", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "03/07/2026 17:56:18", "dataInicio": "20/07/2026", "dataConcl": "20/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-211", "project": "STL IA", "type": "Bug", "summary": "[Intercom] Error Uploading Dog Image in Flexi Creature Creator and Flexi Mesh Pet", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "03/07/2026 15:41:48", "dataInicio": "03/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Highest"}, {"key": "IA-210", "project": "STL IA", "type": "Task", "summary": "URLs para GetDemo | STLAI", "assignee": "Caroline Araújo da Silva", "reporter": "João Crescioni", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-46", "created": "30/06/2026 17:09:26", "dataInicio": "03/07/2026", "dataConcl": "03/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-209", "project": "STL IA", "type": "Task", "summary": "[BUSCA_IA] Abrir diretamente o customizador após clicar na sugestão de busca", "assignee": "silvana souza", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 14:16:05", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-208", "project": "STL IA", "type": "Task", "summary": "[BUSCA_IA] Exibir Customizadores de acordo com a busca", "assignee": "silvana souza", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 14:04:06", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-207", "project": "STL IA", "type": "Task", "summary": "[BUSCA_IA] Exibir resultados com maior relevância", "assignee": "silvana souza", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 13:59:11", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-206", "project": "STL IA", "type": "Incidentes", "summary": "Erro no Strapi _ Exclusão de ID 218783", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 11:57:04", "dataInicio": "13/07/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-205", "project": "STL IA", "type": "Bug", "summary": "[Intercom] Erro de tela preta na página Head Cutter da STLAI", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "29/06/2026 12:58:44", "dataInicio": "01/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "Highest"}, {"key": "IA-204", "project": "STL IA", "type": "Task", "summary": "Falha no envio de e-mail para cadastro no STLAI", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "22/06/2026 16:18:03", "dataInicio": "24/06/2026", "dataConcl": "24/06/2026", "intercom": true, "epic": false, "priority": "Highest"}, {"key": "IA-202", "project": "STL IA", "type": "Story", "summary": "[GetDemo] Identificar e criar usuários novos na STLIA", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "BACK-46", "created": "22/06/2026 14:35:58", "dataInicio": "26/06/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-201", "project": "STL IA", "type": "Task", "summary": "Adicionar filtros no Desk Buddies", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "22/06/2026 11:30:44", "dataInicio": "30/06/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-200", "project": "STL IA", "type": "Task", "summary": "DROP #46 - Halftone Frames / Quadros em Meio-Tom", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "CUSTOM-66", "created": "22/06/2026 11:23:08", "dataInicio": "22/06/2026", "dataConcl": "22/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-191", "project": "STL IA", "type": "Story", "summary": "Habilitar exportação em cores para Spring Minis", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "IA-70", "created": "15/06/2026 15:28:55", "dataInicio": "15/06/2026", "dataConcl": "15/06/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-190", "project": "STL IA", "type": "Story", "summary": "Adicionar controle de fila nos modelos 2D - GPT 2.0", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Jonas Tolentino", "tester": "João Gonzalez", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Inovação", "parent": null, "created": "15/06/2026 13:36:21", "dataInicio": "21/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-188", "project": "STL IA", "type": "Story", "summary": "DROP #45 - Desk Buddy INTEGRAÇÂO", "assignee": "Pedro Henrique A. Cruz", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "15/06/2026 12:00:05", "dataInicio": "17/06/2026", "dataConcl": "03/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-186", "project": "STL IA", "type": "Bug", "summary": "[STLAI] Redirecionamento no STLAI x LOJA", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "11/06/2026 10:59:25", "dataInicio": "11/06/2026", "dataConcl": "11/06/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-185", "project": "STL IA", "type": "Bug", "summary": "[STLAI] Ajuste redirecionamento da página do Customizador de Luzes Personalizadas no Retry", "assignee": "Jonas Tolentino", "reporter": "Caroline Araújo da Silva", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "11/06/2026 10:56:34", "dataInicio": "10/07/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-183", "project": "STL IA", "type": "Task", "summary": "[BUSCA] Interface desorganizada ao mudar para PT-BR", "assignee": "Jonas Tolentino", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "08/06/2026 16:33:51", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-177", "project": "STL IA", "type": "Task", "summary": "QA_SEARCH BAR_ Não está aparecendo os dois Minime Professions que temos", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": "IA-264", "created": "03/06/2026 17:02:57", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-176", "project": "STL IA", "type": "Task", "summary": "QA_SEARCH BAR_ Não está aparecendo todos os drops, exemplo: Trophy lab", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": "IA-264", "created": "03/06/2026 18:15:03", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-175", "project": "STL IA", "type": "Task", "summary": "QA_SEARCH BAR_ Não está aparecendo todos os drops, exemplo: Guild Relics", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": "IA-264", "created": "03/06/2026 18:09:55", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-174", "project": "STL IA", "type": "Task", "summary": "QA_SEARCH BAR_ Thumbnails não estão carregando", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "silvana souza", "tester": null, "status": "Code Review", "stage": "Em dev", "tipo": "Sustentação", "parent": "IA-264", "created": "03/06/2026 16:58:42", "dataInicio": "03/06/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-173", "project": "STL IA", "type": "Task", "summary": "QA_SEARCH BAR_ Não está aparecendo todos os modelos com 'Mini'", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "silvana souza", "tester": null, "status": "Code Review", "stage": "Em dev", "tipo": "Sustentação", "parent": "IA-264", "created": "03/06/2026 16:54:57", "dataInicio": "03/06/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-172", "project": "STL IA", "type": "Story", "summary": "CLONE - Selo COLOR EXPORT", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "IA-129", "created": "02/06/2026 11:51:47", "dataInicio": "30/06/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-171", "project": "STL IA", "type": "Task", "summary": "Inconsistent Base and Size Issues in STLAI Generated Bobble Figures", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/06/2026 11:12:43", "dataInicio": "03/08/2026", "dataConcl": "03/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-170", "project": "STL IA", "type": "Story", "summary": "[Getdemo] na STLIA", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "BACK-46", "created": "02/06/2026 10:16:11", "dataInicio": "17/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-168", "project": "STL IA", "type": "Story", "summary": "Criar modal de erro para NÃO SELEÇÃO DOS FILTROS'", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "IA-112", "created": "29/05/2026 15:46:22", "dataInicio": "02/07/2026", "dataConcl": "10/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-167", "project": "STL IA", "type": "Story", "summary": "Criar modal de erro que comunique claramente o não preenchimento de campos obrigatórios dos customizadores", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Jonas Tolentino", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "IA-112", "created": "28/05/2026 17:55:14", "dataInicio": "13/07/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-166", "project": "STL IA", "type": "Task", "summary": "Bug plataforma STLAI - Todos os modelos", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "28/05/2026 15:23:41", "dataInicio": "03/06/2026", "dataConcl": "03/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-165", "project": "STL IA", "type": "Bug", "summary": "Usuário fica travado ao tentar gerar modelo com duas fotos distintas e ambas não serem reconhecidas pela OpenAI. Precisamos gerar um feedback claro", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "IA-112", "created": "28/05/2026 11:42:35", "dataInicio": "07/07/2026", "dataConcl": "20/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-164", "project": "STL IA", "type": "Story", "summary": "Criar fluxo para envio de email de confirmação de geração do modelo 3D (com ou sem cor)", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": "IA-89", "created": "28/05/2026 09:22:47", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-163", "project": "STL IA", "type": "Story", "summary": "Implementar filtro para modelos coloridos", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": "IA-129", "created": "27/05/2026 18:02:06", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-161", "project": "STL IA", "type": "Story", "summary": "Criação de modelos coloridos em draft (Family magnets e o Make my dog)", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "27/05/2026 15:15:55", "dataInicio": "27/05/2026", "dataConcl": "27/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-160", "project": "STL IA", "type": "Bug", "summary": "Erro ao baixar modelo no STLAI após exportação", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "27/05/2026 14:12:40", "dataInicio": "13/07/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-159", "project": "STL IA", "type": "Story", "summary": "Permitir que o usuário utilize os modelos da biblioteca, já gerados na STLAI, para aplicar as tools que quiser.", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "IA-144", "created": "25/05/2026 15:50:17", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-158", "project": "STL IA", "type": "Bug", "summary": "Refund processed and lithophane lamp print failure on Bambu 3D printers", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "25/05/2026 15:09:36", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-155", "project": "STL IA", "type": "Bug", "summary": "[STLAI] Barra de menu sobrescrevendo títulos no Profile", "assignee": "Jonas Tolentino", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "25/05/2026 13:44:16", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-154", "project": "STL IA", "type": "Story", "summary": "[DS] Integração DROP#42 - Text Utilities", "assignee": "Pedro Henrique A. Cruz", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "25/05/2026 11:20:02", "dataInicio": "26/05/2026", "dataConcl": "02/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-153", "project": "STL IA", "type": "Story", "summary": "Integrar DROP #43 - Flexi Bobble", "assignee": "Pedro Henrique A. Cruz", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "21/05/2026 10:26:40", "dataInicio": "03/06/2026", "dataConcl": "03/06/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-152", "project": "STL IA", "type": "Story", "summary": "Integração DROP #42 - Text Utilities", "assignee": "Pedro Henrique A. Cruz", "reporter": "silvana souza", "developer": "João Gonzalez", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "21/05/2026 10:25:32", "dataInicio": "01/06/2026", "dataConcl": "02/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-151", "project": "STL IA", "type": "Story", "summary": "[DS] Ajustar layout dos filtros para alinhar textos e elementos gráficos.", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Melhoria", "parent": null, "created": "21/05/2026 09:42:29", "dataInicio": "28/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-149", "project": "STL IA", "type": "Task", "summary": "Body Missing When Exporting Mini Me Model", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/05/2026 08:23:10", "dataInicio": "03/06/2026", "dataConcl": "03/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-148", "project": "STL IA", "type": "Task", "summary": "STLAI Custom Lamp Generation Failed with No Retries Available", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/05/2026 07:16:01", "dataInicio": "25/05/2026", "dataConcl": "25/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-147", "project": "STL IA", "type": "Story", "summary": "Qualidade da geração e consumo variável de créditos", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "IA-144", "created": "19/05/2026 16:29:18", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-146", "project": "STL IA", "type": "Story", "summary": "Workbench integrada com múltiplas Tools", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "IA-144", "created": "19/05/2026 16:26:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-145", "project": "STL IA", "type": "Story", "summary": "Image to 3D dentro da seção Tools", "assignee": "silvana souza", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "IA-144", "created": "19/05/2026 16:23:35", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-143", "project": "STL IA", "type": "Story", "summary": "Incosistência nos dados de geração de 2D e 3D - Amplitude", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": "IA-89", "created": "18/05/2026 17:00:34", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-142", "project": "STL IA", "type": "Task", "summary": "Criar contrato para firmar compromisso com o fornecedor da API do Fixer;", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "14/04/2026 15:58:47", "dataInicio": "18/05/2026", "dataConcl": "18/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-141", "project": "STL IA", "type": "Story", "summary": "Revisão de eventos - modelos da FLIX aparecem na IA", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": "IA-89", "created": "18/05/2026 16:16:54", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-139", "project": "STL IA", "type": "Task", "summary": "STLAI model download only includes head, missing full body", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "18/05/2026 10:13:03", "dataInicio": "26/05/2026", "dataConcl": "26/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-138", "project": "STL IA", "type": "Task", "summary": "Mini-Me Standard Model Exports Only Head When Clothing Customized", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "18/05/2026 09:18:53", "dataInicio": "20/05/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-136", "project": "STL IA", "type": "Task", "summary": "Erro na geração do mini me em cores no STLAI", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "15/05/2026 14:42:21", "dataInicio": "15/05/2026", "dataConcl": "15/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-135", "project": "STL IA", "type": "Task", "summary": "Erro ao utilizar ferramenta Cake Topper após assinatura", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "12/05/2026 16:50:55", "dataInicio": "15/05/2026", "dataConcl": "15/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-134", "project": "STL IA", "type": "Task", "summary": "Problema na geração de modelos na STLAI", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "12/05/2026 13:18:45", "dataInicio": "14/05/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-132", "project": "STL IA", "type": "Task", "summary": "STLAI Image Generation Stuck on 'Generating' with Color Feature", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "11/05/2026 13:59:48", "dataInicio": "15/05/2026", "dataConcl": "20/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-131", "project": "STL IA", "type": "Task", "summary": "Dragon model missing left front finger in Bambu Studio", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "11/05/2026 13:37:05", "dataInicio": "15/05/2026", "dataConcl": "15/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-130", "project": "STL IA", "type": "Story", "summary": "Integração customizador DROP #40 - Goal League - Sticker Box", "assignee": "Pedro Henrique A. Cruz", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "11/05/2026 11:59:37", "dataInicio": "12/05/2026", "dataConcl": "22/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-128", "project": "STL IA", "type": "Task", "summary": "[IA] Customizadores", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "08/05/2026 15:38:47", "dataInicio": "15/05/2026", "dataConcl": "15/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-126", "project": "STL IA", "type": "Bug", "summary": "Pen Topper está disponível em produção e não foi lançado", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "05/05/2026 15:12:15", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-124", "project": "STL IA", "type": "Story", "summary": "Criar no Stage Family Magnets, Magnetized portrait e Make my dog para teste de cores", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-70", "created": "05/05/2026 09:38:26", "dataInicio": "03/06/2026", "dataConcl": "03/06/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-123", "project": "STL IA", "type": "Story", "summary": "Integração drop #39 Acessórios de Bar", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "29/04/2026 09:57:54", "dataInicio": "12/05/2026", "dataConcl": "12/05/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-121", "project": "STL IA", "type": "Task", "summary": "Bug STLAI - 3D Photo Lamps", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "27/04/2026 12:00:03", "dataInicio": "25/05/2026", "dataConcl": "25/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-120", "project": "STL IA", "type": "Task", "summary": "Add lógica PT para campos Make it yours e Exclusive, unique", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "24/04/2026 17:57:12", "dataInicio": "07/07/2026", "dataConcl": "21/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-117", "project": "STL IA", "type": "Bug", "summary": "Compra de créditos com a pág em ENG não é possível", "assignee": "Andre Bisewski", "reporter": "silvana souza", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/04/2026 11:38:53", "dataInicio": "29/04/2026", "dataConcl": "05/05/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-114", "project": "STL IA", "type": "Story", "summary": "Experiência Padronizada de Customizadores", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "IA-112", "created": "22/04/2026 11:41:14", "dataInicio": "26/06/2026", "dataConcl": "26/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-113", "project": "STL IA", "type": "Story", "summary": "Criar evento para filtros Realista e Toyart", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": null, "parent": "IA-21", "created": "22/04/2026 11:31:38", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-111", "project": "STL IA", "type": "Story", "summary": "Criar tela pra trackear os modelos coloridos gerados e qual o status destes (completo, falhou, etc)", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-70", "created": "21/04/2026 17:22:39", "dataInicio": "12/05/2026", "dataConcl": "22/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-110", "project": "STL IA", "type": "Story", "summary": "Subir em Draft o Straw Cup Accessories", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "21/04/2026 16:24:51", "dataInicio": "28/04/2026", "dataConcl": "04/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-109", "project": "STL IA", "type": "Story", "summary": "Deixar o Minime Colorido", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "21/04/2026 11:19:13", "dataInicio": "21/04/2026", "dataConcl": "04/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-92", "project": "STL IA", "type": "Story", "summary": "Incluir STLAI no Clarity", "assignee": "Andre Bisewski", "reporter": "silvana souza", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-89", "created": "17/04/2026 18:00:10", "dataInicio": "29/04/2026", "dataConcl": "06/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-91", "project": "STL IA", "type": "Story", "summary": "Criar eventos que faltam para gerações 3D (STLAI)", "assignee": "Andre Bisewski", "reporter": "silvana souza", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-89", "created": "17/04/2026 17:58:23", "dataInicio": "29/04/2026", "dataConcl": "06/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-90", "project": "STL IA", "type": "Story", "summary": "Criar eventos faltantes na geração 2D para STLAI", "assignee": "Andre Bisewski", "reporter": "silvana souza", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-89", "created": "17/04/2026 17:57:11", "dataInicio": "29/04/2026", "dataConcl": "06/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-88", "project": "STL IA", "type": "Story", "summary": "Cadastro do Custom Cable Catchers", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "17/04/2026 16:16:46", "dataInicio": "04/05/2026", "dataConcl": "04/05/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-80", "project": "STL IA", "type": "Story", "summary": "Links da plataforma - IA", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "15/04/2026 17:14:21", "dataInicio": "25/05/2026", "dataConcl": "25/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-79", "project": "STL IA", "type": "Story", "summary": "Exportação de modelos coloridos para impressão direta - Family Magnets + Magnetized portraits  + Make my dog", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-70", "created": "15/04/2026 13:47:05", "dataInicio": "18/05/2026", "dataConcl": "09/06/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-76", "project": "STL IA", "type": "Story", "summary": "Exportação de modelos coloridos para impressão direta - Mini me's", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-70", "created": "15/04/2026 11:58:02", "dataInicio": "17/04/2026", "dataConcl": "04/05/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-74", "project": "STL IA", "type": "Story", "summary": "Ajustar filtros expressões.", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Code Review", "stage": "Em dev", "tipo": "Melhoria", "parent": null, "created": "15/04/2026 11:27:29", "dataInicio": "28/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-73", "project": "STL IA", "type": "Task", "summary": "Criar contrato para firmar compromisso com o fornecedor da API do Fixer", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "IA-70", "created": "14/04/2026 17:54:44", "dataInicio": "15/04/2026", "dataConcl": "18/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-72", "project": "STL IA", "type": "Task", "summary": "Criar guide/documentação do passo a passo de como implementar a funcionalidade das cores;", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "IA-70", "created": "14/04/2026 15:51:00", "dataInicio": "27/04/2026", "dataConcl": "04/05/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-71", "project": "STL IA", "type": "Story", "summary": "Exportação de modelos coloridos para impressão direta - Mini-Flexi", "assignee": "silvana souza", "reporter": "silvana souza", "developer": "silvana souza", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-70", "created": "14/04/2026 15:46:53", "dataInicio": "17/04/2026", "dataConcl": "04/05/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-68", "project": "STL IA", "type": "Bug", "summary": "Campo de tempo está zerado nos Cursos da IA", "assignee": "Jonas Tolentino", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "07/04/2026 17:33:30", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-62", "project": "STL IA", "type": "Story", "summary": "Fluxo para luminárias litophane Drop dia 16/04", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": null, "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "06/04/2026 14:06:24", "dataInicio": "09/04/2026", "dataConcl": "17/04/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-61", "project": "STL IA", "type": "Incidentes", "summary": "[STLAI] Dados de cadastros se perdendo", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "30/03/2026 23:14:36", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-59", "project": "STL IA", "type": "Story", "summary": "Criar fluxo n8n para  Useful Keychains", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "31/03/2026 11:21:57", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-58", "project": "STL IA", "type": "Incidentes", "summary": "Sumiço dos campos realista + toyart e suas expressões, de todos os customizadores que havia sido implementado", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "30/03/2026 15:22:57", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-57", "project": "STL IA", "type": "Story", "summary": "Planejar forma de isolarmos os customizadores da STLAI para ambiente dedicado (STRAPI).", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "30/03/2026 14:03:05", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-55", "project": "STL IA", "type": "Story", "summary": "Identificar problema no strapi ao salvar os customizadores", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "27/03/2026 16:50:01", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-52", "project": "STL IA", "type": "Story", "summary": "Testar fluxo novo para customizador Stanley accessories + integrar prompt N8N", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "25/03/2026 13:55:03", "dataInicio": null, "dataConcl": "17/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-51", "project": "STL IA", "type": "Story", "summary": "Stanley accessories - Mandela dar suporte ao Jon", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "24/03/2026 10:49:35", "dataInicio": null, "dataConcl": "17/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-50", "project": "STL IA", "type": "Story", "summary": "Alterar Idiomas para Pt-Br do Tipo de Personalização", "assignee": "Marcelo Augusto", "reporter": "Caroline Araújo da Silva", "developer": "Pedro Henrique A. Cruz", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "23/03/2026 09:59:31", "dataInicio": "01/06/2026", "dataConcl": "20/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-49", "project": "STL IA", "type": "Story", "summary": "Meme me", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 17:17:21", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-48", "project": "STL IA", "type": "Story", "summary": "Meme me (banheiro)", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 17:17:06", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-47", "project": "STL IA", "type": "Story", "summary": "Minime Book Accessories", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 16:48:08", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-46", "project": "STL IA", "type": "Story", "summary": "Minime Incense holder", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 16:44:34", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-45", "project": "STL IA", "type": "Story", "summary": "Wine holder (nos dois)", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 16:35:58", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-44", "project": "STL IA", "type": "Story", "summary": "Minime Gamer", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 16:25:30", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-43", "project": "STL IA", "type": "Story", "summary": "Roll with me", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 16:07:44", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-42", "project": "STL IA", "type": "Story", "summary": "Planters", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 12:09:03", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-41", "project": "STL IA", "type": "Story", "summary": "Brainy treats", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 10:17:10", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-40", "project": "STL IA", "type": "Story", "summary": "Pourtrait - Can holders", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 10:13:11", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-39", "project": "STL IA", "type": "Story", "summary": "Step buddies", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 10:04:11", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-38", "project": "STL IA", "type": "Story", "summary": "Minime Christmas", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "20/03/2026 09:51:34", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-37", "project": "STL IA", "type": "Story", "summary": "Minime Useful", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "19/03/2026 16:17:00", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-36", "project": "STL IA", "type": "Story", "summary": "Minime Sports", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "19/03/2026 16:11:36", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-35", "project": "STL IA", "type": "Story", "summary": "Minime Professions II", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "19/03/2026 15:51:49", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-34", "project": "STL IA", "type": "Story", "summary": "Minime Professions I", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "19/03/2026 15:41:22", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-33", "project": "STL IA", "type": "Story", "summary": "Minime", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-21", "created": "18/03/2026 01:34:46", "dataInicio": "06/04/2026", "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-32", "project": "STL IA", "type": "Story", "summary": "Adicionar campo de busca", "assignee": "Pedro Henrique A. Cruz", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "17/03/2026 18:06:07", "dataInicio": "25/05/2026", "dataConcl": "01/06/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-31", "project": "STL IA", "type": "Task", "summary": "Teste da API de repair", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/03/2026 13:56:44", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-30", "project": "STL IA", "type": "Bug", "summary": "[SLTAI] Problema com camadas flutuantes no 3D gerado pelo Magnetized Portraits", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/03/2026 10:31:22", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-28", "project": "STL IA", "type": "Story", "summary": "Fluxo Clothes can holder e Acessórios Stanley", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "13/03/2026 10:05:45", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-27", "project": "STL IA", "type": "Story", "summary": "Padronizar layout dos filtros (prompts)", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Code Review", "stage": "Em dev", "tipo": "Melhoria", "parent": null, "created": "12/03/2026 16:48:22", "dataInicio": "08/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-26", "project": "STL IA", "type": "Story", "summary": "[AI] - Adicionar o novo modelo Phone Holder", "assignee": "silvana souza", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "12/03/2026 16:39:52", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "IA-25", "project": "STL IA", "type": "Task", "summary": "Atualizar todos os customizadores para tripo 3.0", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "IA-21", "created": "12/03/2026 16:29:53", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-24", "project": "STL IA", "type": "Story", "summary": "[Minime] Implementar prompt realista e suas expressões", "assignee": "Marcelo Augusto", "reporter": "silvana souza", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-21", "created": "12/03/2026 16:25:05", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-19", "project": "STL IA", "type": "Bug", "summary": "[STLAI] Créditos com valor de Lifetime para planos Mensais com status Expirado", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:26:43", "dataInicio": "29/04/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-18", "project": "STL IA", "type": "Bug", "summary": "[STLAI] Link de compra do plano Lifetime (EN) indisponível", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:25:55", "dataInicio": "29/04/2026", "dataConcl": "05/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "IA-16", "project": "STL IA", "type": "Bug", "summary": "No menu 'Minhas criações', o usuário consegue selecionar um modelo já criado e abrir em customizadores que não são compatíveis com essa criação.", "assignee": "Jonas Tolentino", "reporter": "silvana souza", "developer": "Jonas Tolentino", "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "11/03/2026 15:13:59", "dataInicio": "28/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-13", "project": "STL IA", "type": "Story", "summary": "[AI] Modal de lançamento padrão", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-6", "project": "STL IA", "type": "Story", "summary": "[AI]  Criar automatização das mídias do Media Package da STLAI", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-4", "project": "STL IA", "type": "Task", "summary": "[AI] Modelo SVG  não abre customizadores para edição", "assignee": "Jonas Tolentino", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "IA-3", "project": "STL IA", "type": "Story", "summary": "[AI] Evento de conversão nos geradores", "assignee": "silvana souza", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "IA-21", "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "IA-2", "project": "STL IA", "type": "Story", "summary": "[AI]  Alterar layout da seção de Media Package", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "silvana souza", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": "19/05/2026", "dataConcl": "24/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-356", "project": "STLFLIX", "type": "Story", "summary": "Produtos com estoque primeiro e produtos sem estoque no final.", "assignee": "Marcelo Augusto", "reporter": "Marcelo Augusto", "developer": "Marcelo Augusto", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "07/08/2026 14:58:39", "dataInicio": "07/08/2026", "dataConcl": "07/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-355", "project": "STLFLIX", "type": "Bug", "summary": "[FLIX] Botão de Filamento redireciona para página não encontrada", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "06/08/2026 10:33:41", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-354", "project": "STLFLIX", "type": "Story", "summary": "Criação dos planos do Mercado Pago Argentina via Backoffice", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": null, "status": "Pronta p/ teste", "stage": "Em dev", "tipo": "Melhoria", "parent": "FLIX-257", "created": "05/08/2026 16:29:26", "dataInicio": "05/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-353", "project": "STLFLIX", "type": "Story", "summary": "Integração Front e Back", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": null, "status": "Pronta p/ teste", "stage": "Em dev", "tipo": "Inovação", "parent": "FLIX-257", "created": "05/08/2026 12:10:49", "dataInicio": "05/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-351", "project": "STLFLIX", "type": "Bug", "summary": "Drop aparecendo antes do tempo", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 09:32:31", "dataInicio": "05/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-350", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Cliente sem Cupons referente a assinatura de 4 anos", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 09:23:00", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-349", "project": "STLFLIX", "type": "Bug", "summary": "[FLIX] Indicador de notificação duplicado na navbar", "assignee": "João Crescioni", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "FLIX-305", "created": "04/08/2026 20:42:58", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-348", "project": "STLFLIX", "type": "Spike", "summary": "Integração Mercado Pago + ARCA", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": null, "parent": "FLIX-257", "created": "04/08/2026 14:16:10", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-344", "project": "STLFLIX", "type": "Task", "summary": "[Flix] Criação do Checklist | PT BR", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-45", "created": "18/06/2026 10:54:30", "dataInicio": null, "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-343", "project": "STLFLIX", "type": "Task", "summary": "[FLIX] Criação do Checklist | ENG", "assignee": "Michel Angelo", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-45", "created": "22/06/2026 14:52:53", "dataInicio": null, "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-342", "project": "STLFLIX", "type": "Story", "summary": "Reestruturação do Site Institucional STLFLIX", "assignee": "Michel Angelo", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "19/05/2026 09:17:57", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-341", "project": "STLFLIX", "type": "Story", "summary": "Seletor de idiomas Pt/Br", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "23/04/2026 09:17:56", "dataInicio": null, "dataConcl": "23/04/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-339", "project": "STLFLIX", "type": "Story", "summary": "Alteração dos filtros STLFlix", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "FLIX-142", "created": "02/06/2026 10:25:13", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-338", "project": "STLFLIX", "type": "Story", "summary": "NPS GERAL PLATAFORMA", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "23/04/2026 09:18:11", "dataInicio": null, "dataConcl": "29/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-336", "project": "STLFLIX", "type": "Story", "summary": "Modal e Faixa Promoção Aniversario", "assignee": "João Gonzalez", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "14/07/2026 12:55:50", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-334", "project": "STLFLIX", "type": "Story", "summary": "Redesign Estratégico da Home STLFLIX", "assignee": "João Crescioni", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Em design", "stage": "Em design", "tipo": "Melhoria", "parent": "ACADEMY-45", "created": "16/07/2026 13:12:02", "dataInicio": "16/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-333", "project": "STLFLIX", "type": "Story", "summary": "[ Data ] Avaliação (MEDIANA) ativação de usuários", "assignee": "João Gonzalez", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "23/04/2026 10:59:34", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-332", "project": "STLFLIX", "type": "Story", "summary": "Ações Engajamento", "assignee": "Michel Angelo", "reporter": "Michel Angelo", "developer": null, "tester": null, "status": "Fila da sprint UX", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": "FLIX-305", "created": "31/07/2026 18:20:25", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-330", "project": "STLFLIX", "type": "Story", "summary": "Alterações nova categoria community ideas", "assignee": "Michel Angelo", "reporter": "Michel Angelo", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "06/05/2026 10:22:57", "dataInicio": null, "dataConcl": "15/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-329", "project": "STLFLIX", "type": "Story", "summary": "Testes Implementação Amplitude", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "23/04/2026 09:17:51", "dataInicio": null, "dataConcl": "23/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-326", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Bug na barra de pesquisa", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "04/08/2026 12:00:38", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-325", "project": "STLFLIX", "type": "Bug", "summary": "[Scroll] Z-index dos elementos vs nova navbar", "assignee": "Andre Bisewski", "reporter": "João Crescioni", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Em testes", "stage": "Em dev", "tipo": "Sustentação", "parent": "BACK-51", "created": "04/08/2026 10:29:12", "dataInicio": "04/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-324", "project": "STLFLIX", "type": "Bug", "summary": "[Header] Problema na libração dos cursos ao vivo", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-51", "created": "04/08/2026 10:09:54", "dataInicio": "04/08/2026", "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-322", "project": "STLFLIX", "type": "Story", "summary": "Melhoria de performance e custos da platforma STLFLIX", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": null, "status": "Code Review", "stage": "Em dev", "tipo": "Melhoria", "parent": null, "created": "03/08/2026 13:25:52", "dataInicio": "03/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-321", "project": "STLFLIX", "type": "Task", "summary": "[Intercom] O cliente não recebeu o e-mail com os cupons de desconto da Creality.", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "31/07/2026 15:09:57", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-320", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] não gera o sinete com a logo", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Aguardado suporte", "stage": "Análise técnica", "tipo": null, "parent": null, "created": "30/07/2026 09:23:06", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-319", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Não está traduzindo completa a página de Inglês para PT-BR", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "30/07/2026 07:59:19", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-318", "project": "STLFLIX", "type": "Spike", "summary": "Exploração técnica: conexão com APIs do Mercado Pago Argentina no ecossistema STLFlix", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "FLIX-257", "created": "29/07/2026 18:22:50", "dataInicio": "04/08/2026", "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-317", "project": "STLFLIX", "type": "Story", "summary": "Novo layout STLFlix - Troca da Home", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da sprint UX", "stage": "Pronta pra dev", "tipo": null, "parent": "FLIX-305", "created": "29/07/2026 18:21:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-316", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Cliente sem acesso a turma 8 do Vivendo de Impressão 3D", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "29/07/2026 15:29:20", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-311", "project": "STLFLIX", "type": "Bug", "summary": "Problema na tradução de Português", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "28/07/2026 14:18:40", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-307", "project": "STLFLIX", "type": "Bug", "summary": "Produto aparecendo da Flix antes do lançamento", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "27/07/2026 15:17:51", "dataInicio": "27/07/2026", "dataConcl": "03/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-306", "project": "STLFLIX", "type": "Story", "summary": "[Flix] Nova Header STLFlix", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "BACK-51", "created": "27/07/2026 09:20:50", "dataInicio": "27/07/2026", "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-304", "project": "STLFLIX", "type": "Bug", "summary": "[MyStore] Frete sendo calculado como EUA x BRASIL em vez de BRASIL X BRASIL", "assignee": "Marcelo Augusto", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "24/07/2026 13:41:13", "dataInicio": "24/07/2026", "dataConcl": "05/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-296", "project": "STLFLIX", "type": "Task", "summary": "Ressarcimento de Coins na FLIX do usuário", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "17/07/2026 18:34:33", "dataInicio": "05/08/2026", "dataConcl": "05/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-295", "project": "STLFLIX", "type": "Bug", "summary": "Erro ao gerar Anúncio", "assignee": "Marcelo Augusto", "reporter": "Caroline Araújo da Silva", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 15:13:47", "dataInicio": "21/07/2026", "dataConcl": "29/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-285", "project": "STLFLIX", "type": "Story", "summary": "[ES] Traduzir todas strings da FLIX para Espanhol hardcoded", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": "Caroline Araújo da Silva", "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": "FLIX-283", "created": "20/07/2026 09:47:23", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-284", "project": "STLFLIX", "type": "Story", "summary": "[ES] STLFlix em espanhol", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "FLIX-283", "created": "20/07/2026 09:47:21", "dataInicio": "22/07/2026", "dataConcl": "31/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-282", "project": "STLFLIX", "type": "Story", "summary": "Atualização de segurança dos STL's no S3", "assignee": "Pedro Henrique A. Cruz", "reporter": "Andre Bisewski", "developer": "Pedro Henrique A. Cruz", "tester": null, "status": "Em DEV", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "18/07/2026 22:48:08", "dataInicio": "22/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-281", "project": "STLFLIX", "type": "Story", "summary": "Varredura geral de segurança", "assignee": "Caroline Araújo da Silva", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "17/07/2026 11:27:21", "dataInicio": "17/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-280", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Problema ao baixar modelo de rosto para impressão 3D", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "17/07/2026 09:27:37", "dataInicio": "23/07/2026", "dataConcl": "23/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-278", "project": "STLFLIX", "type": "Story", "summary": "Header + Pop-up personalizados da Oferta", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "15/07/2026 17:03:16", "dataInicio": "16/07/2026", "dataConcl": "24/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-277", "project": "STLFLIX", "type": "Story", "summary": "Modelo padrão de download", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Melhoria", "parent": "BACK-46", "created": "15/07/2026 16:48:27", "dataInicio": "23/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-276", "project": "STLFLIX", "type": "Task", "summary": "[Melhoria - STLFLIX] Opção de Personalizar a Coleção do usuário", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "15/07/2026 13:35:43", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-273", "project": "STLFLIX", "type": "Task", "summary": "[Intercom] Coleção de modelos não abre, redireciona para página inicial", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "15/07/2026 12:08:42", "dataInicio": "15/07/2026", "dataConcl": "23/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-266", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Subscription Duration and Payment Verification Issues", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "15/07/2026 10:05:41", "dataInicio": "15/07/2026", "dataConcl": "23/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-265", "project": "STLFLIX", "type": "Task", "summary": "Plano mensal cadastrado incorretamente como Ilimitado", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "14/07/2026 14:44:47", "dataInicio": "04/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-264", "project": "STLFLIX", "type": "Task", "summary": "[Intercom] Dúvidas sobre upgrade e acesso a modelos no plano anual da STLFLIX", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "14/07/2026 13:47:41", "dataInicio": "15/07/2026", "dataConcl": "14/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-262", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Problemas de navegação e header piscando no macOS", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 14:13:43", "dataInicio": "13/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-261", "project": "STLFLIX", "type": "Story", "summary": "Atualizar com o Cronograma completo de aulas - Página 4 anos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-48", "created": "13/07/2026 13:32:34", "dataInicio": "14/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-260", "project": "STLFLIX", "type": "Story", "summary": "Loja em espanhol", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "FLIX-257", "created": "13/07/2026 11:00:26", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-259", "project": "STLFLIX", "type": "Story", "summary": "Integração com Ranko", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "FLIX-257", "created": "13/07/2026 11:00:21", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-258", "project": "STLFLIX", "type": "Story", "summary": "[AR] Conexão MercadoPago", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "FLIX-257", "created": "13/07/2026 11:00:10", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-256", "project": "STLFLIX", "type": "Bug", "summary": "[STLFLIX_US] Falha na integração de compras do plano US - ANUAL - GET", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 10:41:30", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-255", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Account Creation Failure and Login Issues for Walter Smith", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 09:27:53", "dataInicio": "13/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-254", "project": "STLFLIX", "type": "Task", "summary": "Gateway de pagamento das impressoras e integração loja e STL Seller", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 16:02:51", "dataInicio": "14/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-253", "project": "STLFLIX", "type": "Task", "summary": "Retirar informações ds FAQs", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 15:15:23", "dataInicio": "10/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-252", "project": "STLFLIX", "type": "Task", "summary": "Alterar nome no menu - Aulas Extras", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 14:48:32", "dataInicio": "10/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-251", "project": "STLFLIX", "type": "Task", "summary": "PÁGINA DE UPSELL Global", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 14:38:53", "dataInicio": "10/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-250", "project": "STLFLIX", "type": "Task", "summary": "PÁGINA DE UPSELL BR", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 14:33:22", "dataInicio": "10/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-249", "project": "STLFLIX", "type": "Task", "summary": "Novas datas dos cursos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 14:26:21", "dataInicio": "10/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-248", "project": "STLFLIX", "type": "Task", "summary": "[FLIX-FILAMENTO] Créditos de plano 4 anos está substituindo créditos anteriores", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/07/2026 16:23:56", "dataInicio": "10/07/2026", "dataConcl": "27/07/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-247", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Problema com desconto e créditos na compra do plano 4 anos", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/07/2026 15:21:51", "dataInicio": "09/07/2026", "dataConcl": "09/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-246", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Créditos de filamentos do plano STLflix não creditados desde junho", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/07/2026 11:37:32", "dataInicio": "09/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-243", "project": "STLFLIX", "type": "Story", "summary": "[Intercom] Solicitação de carta de autorização para venda em marketplace", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "08/07/2026 13:51:37", "dataInicio": "08/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "FLIX-242", "project": "STLFLIX", "type": "Story", "summary": "Desativar onboarding atual para os planos da oferta de 4 anos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "08/07/2026 11:33:33", "dataInicio": "08/07/2026", "dataConcl": "14/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-241", "project": "STLFLIX", "type": "Task", "summary": "Embed - Assinantes vitalicios - Plataforma Global", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/07/2026 19:18:59", "dataInicio": "09/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-240", "project": "STLFLIX", "type": "Task", "summary": "Página de upsell para vitalícios  GLOBAL STLFLIX", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "08/07/2026 09:36:54", "dataInicio": "09/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-239", "project": "STLFLIX", "type": "Task", "summary": "Embed - Assinantes vitalicios - Plataforma BR", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/07/2026 19:14:25", "dataInicio": "09/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-238", "project": "STLFLIX", "type": "Bug", "summary": "[Onboarding] Verificar steps Onboarding do STLFLIX", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "07/07/2026 11:04:21", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-236", "project": "STLFLIX", "type": "Task", "summary": "[Intercom] Erro na ativação e download após assinatura", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/07/2026 13:27:02", "dataInicio": "07/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-233", "project": "STLFLIX", "type": "Story", "summary": "Passar o finder na planilha do Etsy", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "SELLER-29", "created": "03/07/2026 11:04:47", "dataInicio": "04/07/2026", "dataConcl": "09/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-232", "project": "STLFLIX", "type": "Task", "summary": "Criação de ambientes  dos Cursos ao vivo", "assignee": "Ray Lima", "reporter": "Ray Lima", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "02/07/2026 17:04:32", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-231", "project": "STLFLIX", "type": "Task", "summary": "Mudanças para aniversário no menubar da plataforma", "assignee": "Ray Lima", "reporter": "Ray Lima", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "02/07/2026 17:03:54", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-230", "project": "STLFLIX", "type": "Bug", "summary": "[Intercom] Problema de integração na conta da plataforma para cliente com P2S Combo", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/07/2026 16:44:03", "dataInicio": "03/07/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-228", "project": "STLFLIX", "type": "Task", "summary": "[Intercom] Opção de cancelar por dentro da conta.", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/07/2026 10:48:19", "dataInicio": "02/07/2026", "dataConcl": "15/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-227", "project": "STLFLIX", "type": "Story", "summary": "[Intercom] Suggestion for Bulk Model Download via Google Drive", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "02/07/2026 10:03:21", "dataInicio": "03/08/2026", "dataConcl": "03/08/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "FLIX-226", "project": "STLFLIX", "type": "Story", "summary": "Subir infra do Seller", "assignee": "Pedro Henrique A. Cruz", "reporter": "Andre Bisewski", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "01/07/2026 18:00:58", "dataInicio": "03/07/2026", "dataConcl": "16/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-225", "project": "STLFLIX", "type": "Bug", "summary": "[MYSTORE] Erro ao adicionar Atributo", "assignee": "Marcelo Augusto", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "01/07/2026 16:32:06", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-220", "project": "STLFLIX", "type": "Task", "summary": "URLs para GetDemo | STLFLIX", "assignee": "Andre Bisewski", "reporter": "João Crescioni", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-46", "created": "30/06/2026 16:37:31", "dataInicio": "13/07/2026", "dataConcl": "24/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-219", "project": "STLFLIX", "type": "Story", "summary": "Atualizar Macro Categoria dos produtos via banco de dados a partir de planilha", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "FLIX-168", "created": "01/07/2026 09:52:44", "dataInicio": "02/07/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-218", "project": "STLFLIX", "type": "Bug", "summary": "Compra de order bump não integrada no backend", "assignee": "Ray Lima", "reporter": "Ray Lima", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 16:13:35", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-217", "project": "STLFLIX", "type": "Task", "summary": "Compra Order Bump com desconto no primeiro mês", "assignee": "Ray Lima", "reporter": "Ray Lima", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 15:44:57", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-216", "project": "STLFLIX", "type": "Bug", "summary": "Order Bump não aparece na versão mobile", "assignee": "Ray Lima", "reporter": "Ray Lima", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "30/06/2026 15:41:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-213", "project": "STLFLIX", "type": "Task", "summary": "[Intercom] Download Issues", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "26/06/2026 11:51:43", "dataInicio": "29/06/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-212", "project": "STLFLIX", "type": "Task", "summary": "[Intercom] Some parte da descrição do modelo quando altera para PT-BR", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "25/06/2026 14:41:55", "dataInicio": "25/06/2026", "dataConcl": "13/07/2026", "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-211", "project": "STLFLIX", "type": "Story", "summary": "Exibição automática dos guias GetDemo - 7 dias", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "BACK-46", "created": "25/06/2026 09:32:30", "dataInicio": "26/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-210", "project": "STLFLIX", "type": "Bug", "summary": "Tela de primeira tela não carrega", "assignee": "Ray Lima", "reporter": "Ray Lima", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "23/06/2026 09:33:35", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-209", "project": "STLFLIX", "type": "Task", "summary": "Adicionar script ao header da loja br e get.stlflix (CRO)", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "João Gonzalez", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/06/2026 09:25:35", "dataInicio": "30/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-208", "project": "STLFLIX", "type": "Task", "summary": "Adicionar script ao header da loja br e lp.stlflix (CRO)", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "23/06/2026 09:05:05", "dataInicio": "25/06/2026", "dataConcl": "30/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-206", "project": "STLFLIX", "type": "Story", "summary": "banner em inglês mesmo com idioma PT-BR selecionado", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": null, "created": "19/06/2026 16:55:10", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "FLIX-205", "project": "STLFLIX", "type": "Story", "summary": "[Intercom] Sugestão de melhoria - API pública", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "18/06/2026 15:41:42", "dataInicio": "19/06/2026", "dataConcl": "19/06/2026", "intercom": true, "epic": false, "priority": "normal"}, {"key": "FLIX-204", "project": "STLFLIX", "type": "Story", "summary": "[Intercom] Sugestão de melhoria - menu Central de ajuda", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": null, "created": "18/06/2026 15:35:59", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "FLIX-203", "project": "STLFLIX", "type": "Story", "summary": "[Intercom] Sugestão de melhoria - explorar modelos e filtros.", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": null, "created": "18/06/2026 15:14:37", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "FLIX-173", "project": "STLFLIX", "type": "Task", "summary": "[MyStore] Extração de Dados de Adoção", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "15/06/2026 14:14:02", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-172", "project": "STLFLIX", "type": "Story", "summary": "[Explore] Aplicar filtros técnicos pelo menu superior do Explore", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "FLIX-168", "created": "15/06/2026 11:58:10", "dataInicio": "17/06/2026", "dataConcl": "25/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-171", "project": "STLFLIX", "type": "Story", "summary": "[Explore] Remover filtros ativos individualmente ou em bloco", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "FLIX-168", "created": "15/06/2026 11:57:10", "dataInicio": "17/07/2026", "dataConcl": "23/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-170", "project": "STLFLIX", "type": "Story", "summary": "[Explore] Ajustar o número de modelos exibidos por linha no grid", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "FLIX-168", "created": "15/06/2026 11:55:50", "dataInicio": "16/07/2026", "dataConcl": "23/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-169", "project": "STLFLIX", "type": "Story", "summary": "[Exeplore] Filtrar modelos por contexto de venda", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "FLIX-168", "created": "15/06/2026 11:43:45", "dataInicio": "16/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-167", "project": "STLFLIX", "type": "Story", "summary": "[GetDemo] Segmentar usuários novos por projeto", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "BACK-46", "created": "15/06/2026 11:10:27", "dataInicio": "17/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-166", "project": "STLFLIX", "type": "Story", "summary": "[GetDemo] Identificar e criar usuários novos", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "BACK-46", "created": "15/06/2026 11:09:10", "dataInicio": "17/06/2026", "dataConcl": "02/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-165", "project": "STLFLIX", "type": "Story", "summary": "[MyStore] Intercom na MyStore", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Fila da Sprint", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "15/06/2026 10:01:13", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-152", "project": "STLFLIX", "type": "Task", "summary": "Acesso ao domínio da stlflix.com", "assignee": "Pedro Henrique A. Cruz", "reporter": "Lucas Melo", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "11/06/2026 15:02:46", "dataInicio": "19/06/2026", "dataConcl": "22/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-151", "project": "STLFLIX", "type": "Story", "summary": "Atualização de SSO após atualização do redirect na stlflix.com.br", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/06/2026 13:13:08", "dataInicio": "10/06/2026", "dataConcl": "11/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-150", "project": "STLFLIX", "type": "Task", "summary": "Analise de contas sem faturamento", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "10/06/2026 11:53:16", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-149", "project": "STLFLIX", "type": "Task", "summary": "DROP #44 - Personalized Projections", "assignee": "Pedro Henrique A. Cruz", "reporter": "Pedro Henrique A. Cruz", "developer": "Pedro Henrique A. Cruz", "tester": "João Gonzalez", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/06/2026 01:57:22", "dataInicio": "10/06/2026", "dataConcl": "15/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-148", "project": "STLFLIX", "type": "Task", "summary": "[Ambientes]", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "09/06/2026 13:35:54", "dataInicio": "09/06/2026", "dataConcl": "09/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-147", "project": "STLFLIX", "type": "Task", "summary": "[MYSTORE]  Alterar cor da fonte no Checkout da Loja", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "08/06/2026 13:09:41", "dataInicio": "25/06/2026", "dataConcl": "25/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-146", "project": "STLFLIX", "type": "Bug", "summary": "[MYSTORE] Informação de Configuração de provedor de pagamento Incorreta", "assignee": "Marcelo Augusto", "reporter": "Caroline Araújo da Silva", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "08/06/2026 10:42:06", "dataInicio": "08/06/2026", "dataConcl": "08/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-145", "project": "STLFLIX", "type": "Bug", "summary": "Problema MYStore", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "08/06/2026 09:38:02", "dataInicio": "23/06/2026", "dataConcl": "25/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-143", "project": "STLFLIX", "type": "Task", "summary": "upgrade do postgres  para versão 14", "assignee": "Pedro Henrique A. Cruz", "reporter": "Pedro Henrique A. Cruz", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "03/06/2026 14:08:47", "dataInicio": "03/06/2026", "dataConcl": "03/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-141", "project": "STLFLIX", "type": "Story", "summary": "[Getdemo] na flix", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": "BACK-46", "created": "02/06/2026 10:15:41", "dataInicio": "17/06/2026", "dataConcl": "06/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-140", "project": "STLFLIX", "type": "Task", "summary": "Investigar motivo do enchimento dos discos das instâncias mysql", "assignee": "Pedro Henrique A. Cruz", "reporter": "Pedro Henrique A. Cruz", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "26/05/2026 12:44:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-138", "project": "STLFLIX", "type": "Story", "summary": "Filtros de Macro Categoria e Categoria Independentes", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "22/05/2026 14:34:32", "dataInicio": "10/06/2026", "dataConcl": "12/06/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-135", "project": "STLFLIX", "type": "Task", "summary": "Solicitação técnica — STLFLIX EN Prioridade", "assignee": "Andre Bisewski", "reporter": "Rene Antonio", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "18/05/2026 18:26:14", "dataInicio": "21/05/2026", "dataConcl": "01/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-132", "project": "STLFLIX", "type": "Story", "summary": "Integração DROP #41 - Button Football Player", "assignee": "Pedro Henrique A. Cruz", "reporter": "silvana souza", "developer": "Pedro Henrique A. Cruz", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "18/05/2026 12:08:02", "dataInicio": "19/05/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-131", "project": "STLFLIX", "type": "Bug", "summary": "Cupom de desconto não aplicado na nova assinatura", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/05/2026 09:35:07", "dataInicio": "13/05/2026", "dataConcl": "19/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-130", "project": "STLFLIX", "type": "Task", "summary": "[INTEGRAÇÃO] Woo.com x SLTLFIX não integrou no plano \"Print like a pro\" Course + 3 months of STLFLIX Commercial", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "12/05/2026 10:02:53", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-129", "project": "STLFLIX", "type": "Story", "summary": "Migração de Gateway Elite3d para LIA", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "12/05/2026 09:21:42", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-128", "project": "STLFLIX", "type": "Incidentes", "summary": "Drop da semana com Bug", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "11/05/2026 10:36:27", "dataInicio": "11/05/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-124", "project": "STLFLIX", "type": "Task", "summary": "Revisar configuração do chatwoot + n8n do Lucas", "assignee": null, "reporter": "Pedro Henrique A. Cruz", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "06/05/2026 14:47:18", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-123", "project": "STLFLIX", "type": "Story", "summary": "Atualizar Ordenação de Filtros categorias [ HOME ]", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-142", "created": "06/05/2026 10:18:35", "dataInicio": "12/05/2026", "dataConcl": "21/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-121", "project": "STLFLIX", "type": "Bug", "summary": "CLONE - Cobrança indevida no cartão após mês grátis no STLFLIX", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "29/04/2026 08:33:15", "dataInicio": "29/04/2026", "dataConcl": "29/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-120", "project": "STLFLIX", "type": "Story", "summary": "Retirar modelo da busca na Flix", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "27/04/2026 11:06:00", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-118", "project": "STLFLIX", "type": "Incidentes", "summary": "Assinatura ativa não sincroniza com backend [FLIX] [STRIPE]", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "24/04/2026 10:16:25", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-117", "project": "STLFLIX", "type": "Story", "summary": "Liberação do PGAdmin para o Lucas", "assignee": "Pedro Henrique A. Cruz", "reporter": "Marcelo Augusto", "developer": "Pedro Henrique A. Cruz", "tester": "Pedro Henrique A. Cruz", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "21/04/2026 15:39:57", "dataInicio": "07/05/2026", "dataConcl": "13/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-90", "project": "STLFLIX", "type": "Story", "summary": "Links da plataforma - FLIX", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "15/04/2026 09:58:11", "dataInicio": "30/04/2026", "dataConcl": "05/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-89", "project": "STLFLIX", "type": "Bug", "summary": "Créditos de filamentos não recebidos há três meses", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/04/2026 13:24:07", "dataInicio": null, "dataConcl": "15/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-88", "project": "STLFLIX", "type": "Bug", "summary": "Problema com acesso e benefícios na plataforma STLFLIX após troca de plano", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/04/2026 09:39:20", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-87", "project": "STLFLIX", "type": "Bug", "summary": "Problema com exibição dos cupons de desconto na conta do cliente", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/04/2026 09:03:40", "dataInicio": null, "dataConcl": "15/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-85", "project": "STLFLIX", "type": "Story", "summary": "Atualização lógica e visualização dos bônus das impressoras", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": null, "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "14/04/2026 16:39:53", "dataInicio": "15/04/2026", "dataConcl": "06/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-84", "project": "STLFLIX", "type": "Story", "summary": "Adicionar informação do que foi comprado ao Asaas no campo \"descrição\"", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "14/04/2026 16:23:35", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-76", "project": "STLFLIX", "type": "Task", "summary": "Crédito não creditado na conta do cliente", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/04/2026 11:16:57", "dataInicio": null, "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-75", "project": "STLFLIX", "type": "Story", "summary": "Atualização de Best Sellers", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "07/04/2026 14:19:16", "dataInicio": "29/04/2026", "dataConcl": "05/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-74", "project": "STLFLIX", "type": "Task", "summary": "Desconto de filamento mensal não aplicado na plataforma", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "02/04/2026 10:44:12", "dataInicio": null, "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-73", "project": "STLFLIX", "type": "Task", "summary": "[ASAAS] Verificar Integração do ASAAS para criações de contas no FLIX e AI", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/04/2026 11:20:35", "dataInicio": null, "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-72", "project": "STLFLIX", "type": "Task", "summary": "Desconto de assinatura em filamentos não aplicado este mês", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/04/2026 11:33:25", "dataInicio": null, "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-71", "project": "STLFLIX", "type": "Task", "summary": "[Solicitações] Clone – Desconto de filamento mensal não aplicado na plataforma", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/04/2026 10:50:34", "dataInicio": "08/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-70", "project": "STLFLIX", "type": "Task", "summary": "[Solicitações] Clone – Desconto de assinatura em filamentos não aplicado este mês", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/04/2026 10:50:15", "dataInicio": "08/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-69", "project": "STLFLIX", "type": "Task", "summary": "[Solicitações] Clone – Crédito não creditado na conta do cliente", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/04/2026 10:49:34", "dataInicio": "08/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-68", "project": "STLFLIX", "type": "Story", "summary": "Nova Macro Categoria - Useful & Design", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-142", "created": "07/04/2026 10:44:02", "dataInicio": "29/04/2026", "dataConcl": "06/05/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-67", "project": "STLFLIX", "type": "Incidentes", "summary": "[Solicitações] Clone – Erro na instalação de scripts após instabilidade no site", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "07/04/2026 10:30:30", "dataInicio": "07/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-66", "project": "STLFLIX", "type": "Incidentes", "summary": "Vulnerabilidade Lojas (.com e .com.br)", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "06/04/2026 17:37:14", "dataInicio": "06/04/2026", "dataConcl": "22/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-62", "project": "STLFLIX", "type": "Bug", "summary": "Verificar duplicidade de contas", "assignee": null, "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "06/04/2026 13:23:41", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-58", "project": "STLFLIX", "type": "Bug", "summary": "Modelos não aparecem como adquiridos após compra de 300 STLcoins", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "01/04/2026 10:18:28", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-57", "project": "STLFLIX", "type": "Story", "summary": "Integração dos novos campos de tradução", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": null, "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "01/04/2026 12:26:39", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-56", "project": "STLFLIX", "type": "Story", "summary": "Gerar 5k cupons para polymaker e fazer mini tutorial", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "31/03/2026 09:53:07", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-54", "project": "STLFLIX", "type": "Story", "summary": "Marca D'água no arquivo STL Flix", "assignee": "Pedro Henrique A. Cruz", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": null, "parent": null, "created": "30/03/2026 14:01:52", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-52", "project": "STLFLIX", "type": "Story", "summary": "[LP] Configuração lp.stlflix.com.br", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "26/03/2026 18:24:13", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-51", "project": "STLFLIX", "type": "Task", "summary": "Estudo de usuários BOTs", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "25/03/2026 14:11:28", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-50", "project": "STLFLIX", "type": "Bug", "summary": "Checkout global dando Bad Gateway em alguns contextos", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "24/03/2026 12:39:58", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "FLIX-49", "project": "STLFLIX", "type": "Incidentes", "summary": "Status do pedido não atualiza após pagamento via PIX", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "24/03/2026 10:37:47", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-48", "project": "STLFLIX", "type": "Story", "summary": "Criação (Duplicar do get) o ambiente wordpress e subdominio: lp.stlflix.com.br", "assignee": "Pedro Henrique A. Cruz", "reporter": "João Gonzalez", "developer": "Pedro Henrique A. Cruz", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "23/03/2026 13:26:43", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-46", "project": "STLFLIX", "type": "Task", "summary": "Input de dados demográficos e telefone tabela up_users", "assignee": "Andre Bisewski", "reporter": "Rene Antonio", "developer": null, "tester": null, "status": "Pronto P/ DEV", "stage": "Pronta pra dev", "tipo": "Sustentação", "parent": null, "created": "23/03/2026 11:48:10", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-45", "project": "STLFLIX", "type": "Bug", "summary": "[STLAI] Erro ao redirecionar usuário do STLFlix para STL AI sem assinatura ativa", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "19/03/2026 10:18:18", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-44", "project": "STLFLIX", "type": "Story", "summary": "Exportar/Solicitar tradução/Subir atualização dos campos das categorias/tags/macro categories  que precisam ser traduzidos", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "18/03/2026 10:50:27", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-43", "project": "STLFLIX", "type": "Story", "summary": "Salvar preferencia de idioma no perfil do usuário", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "18/03/2026 10:26:24", "dataInicio": "14/04/2026", "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-42", "project": "STLFLIX", "type": "Story", "summary": "Adicionar no menu possibilidade de alterar idioma", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "18/03/2026 10:26:11", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-41", "project": "STLFLIX", "type": "Story", "summary": "Rever lógica de redirect para idioma conforme localização do usuário", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": null, "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "18/03/2026 10:25:37", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-40", "project": "STLFLIX", "type": "Story", "summary": "Exportar/Traduzir/Subir atualização dos campos que precisam ser traduzidos", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "18/03/2026 10:24:48", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-39", "project": "STLFLIX", "type": "Story", "summary": "Criar campos no backend para campos em pt-br", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": null, "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "18/03/2026 10:23:58", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-38", "project": "STLFLIX", "type": "Story", "summary": "Traduzir todas strings hardcoded", "assignee": "Andre Bisewski", "reporter": "Andre Bisewski", "developer": null, "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "18/03/2026 10:23:06", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-37", "project": "STLFLIX", "type": "Bug", "summary": "[STLFLIX] Loading duplicando ao adicionar produto a Store", "assignee": null, "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "17/03/2026 17:19:08", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Low"}, {"key": "FLIX-33", "project": "STLFLIX", "type": "Bug", "summary": "[Checkout] Possível lentidão", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/03/2026 10:47:05", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-30", "project": "STLFLIX", "type": "Bug", "summary": "STLFLIX HOM- Ambiente de Homologação com Roleta sem tempo de Giro", "assignee": null, "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:29:43", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-29", "project": "STLFLIX", "type": "Bug", "summary": "[STLFLIX] SSO STLAI > FLIX | FLIX > AI  não funciona", "assignee": null, "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:28:16", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-28", "project": "STLFLIX", "type": "Bug", "summary": "[STLFLIX] Ícone desalinhado/sobreposto na barra de menu", "assignee": null, "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:23:52", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-27", "project": "STLFLIX", "type": "Bug", "summary": "[STLFLIX] Falha ao carregar Drops (Voltou)", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 14:23:02", "dataInicio": "15/04/2026", "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-26", "project": "STLFLIX", "type": "Bug", "summary": "Instabilidade ao finalizar compra", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "12/03/2026 10:46:28", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "FLIX-22", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Revisão dos recursos associados às lojas na AWS", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": "15/04/2026", "dataConcl": "15/04/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "FLIX-21", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Integração Asaas", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "FLIX-20", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Implementar lógica de redirect por produto", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "FLIX-3", "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-19", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Evento Amplitude Community Ideas", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "silvana souza", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "FLIX-18", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Migração da loja .com.br para Fabweb", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "FLIX-17", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Alterar o fluxo dos modelos Sign generator e Family magnets para quando o usuário fechar o customizador, voltar para a pg do customizador em si. Como os outros customizadores fazem.", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-16", "project": "STLFLIX", "type": "Bug", "summary": "[STLFLIX] Ajustar bug scroll (up/down) no carrocel do TOP 20 da plataforma", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "16/04/2026", "intercom": false, "epic": false, "priority": "High"}, {"key": "FLIX-15", "project": "STLFLIX", "type": "Story", "summary": "[Checkout] Mentoria AC-3D - Acelerador 3D STLflix", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "FLIX-14", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Algoritmo de trending  Community Ideas", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "FLIX-12", "project": "STLFLIX", "type": "Story", "summary": "[STLFLIX] Status da assinatura", "assignee": null, "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "10/03/2026 15:11:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Low"}, {"key": "BACK-49", "project": "Backoffice", "type": "Story", "summary": "Pendências GetDemo", "assignee": "Michel Angelo", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "10/07/2026 13:59:32", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-48", "project": "Backoffice", "type": "Story", "summary": "Criação do Brandbook Ecossistema STLFLIX", "assignee": "João Crescioni", "reporter": "Michel Angelo", "developer": "João Crescioni", "tester": null, "status": "Em design", "stage": "Em design", "tipo": "Melhoria", "parent": "FLIX-305", "created": "19/05/2026 11:20:15", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-47", "project": "Backoffice", "type": "Story", "summary": "[LPs] Redesign Geral das Páginas de Assinatura - Ecossistema STLFLIX", "assignee": "Michel Angelo", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "23/06/2026 09:18:35", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-44", "project": "Backoffice", "type": "Story", "summary": "Cancelar assinatura Seller", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-35", "created": "29/07/2026 21:21:05", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-43", "project": "Backoffice", "type": "Story", "summary": "[Seller] Backoffice", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Pronta p/ teste", "stage": "Em dev", "tipo": "Melhoria", "parent": "BACK-35", "created": "23/07/2026 16:57:32", "dataInicio": "24/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-42", "project": "Backoffice", "type": "Story", "summary": "Visualizar uso e saldo de créditos do STLSeller, incluindo Geração de anúncio (Core/Premium) e Postagem do anúncio", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-35", "created": "23/07/2026 16:57:01", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-41", "project": "Backoffice", "type": "Story", "summary": "Visualizar histórico de planos e assinaturas do STLSeller da conta", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-35", "created": "23/07/2026 16:56:47", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-40", "project": "Backoffice", "type": "Story", "summary": "Gerar senha temporária de login para o seller", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-35", "created": "23/07/2026 16:56:36", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-39", "project": "Backoffice", "type": "Story", "summary": "Editar o e-mail cadastrado na conta", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-35", "created": "23/07/2026 16:56:27", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-38", "project": "Backoffice", "type": "Story", "summary": "Visualizar dados básicos da conta", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-35", "created": "23/07/2026 16:56:19", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-37", "project": "Backoffice", "type": "Story", "summary": "Buscar uma conta por nome, e-mail ou ID", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-35", "created": "23/07/2026 16:55:58", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-34", "project": "Backoffice", "type": "Task", "summary": "Erro de integração entre Hotmart > Woo Commerce > plano no backend", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "17/07/2026 14:47:53", "dataInicio": "31/07/2026", "dataConcl": "31/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-33", "project": "Backoffice", "type": "Task", "summary": "Usuário adquiriu a assinatura, o valor foi pago e registrado no woo commerce, mas isso não gerou um acesso no backend da STLFLIX", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/07/2026 14:36:49", "dataInicio": "22/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-32", "project": "Backoffice", "type": "Bug", "summary": "[INTERCOM] Erro no Woo Commerce impede a criação de usuário no backend da FLIX", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Pronto P/ Deploy", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "16/07/2026 11:06:05", "dataInicio": "21/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "BACK-31", "project": "Backoffice", "type": "Task", "summary": "Unificação de contas e problema com acesso ao plano 4 anos STLFLIX", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "16/07/2026 10:21:45", "dataInicio": "03/08/2026", "dataConcl": "03/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-30", "project": "Backoffice", "type": "Task", "summary": "Adicionar Drops na categoria feira", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 17:28:38", "dataInicio": "15/07/2026", "dataConcl": "22/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-29", "project": "Backoffice", "type": "Task", "summary": "Adicionar Drops na categoria Best Seller", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 17:31:25", "dataInicio": "15/07/2026", "dataConcl": "22/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-28", "project": "Backoffice", "type": "Story", "summary": "Adicionar Drops à Categoria no Backoffice", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "13/07/2026 17:27:46", "dataInicio": "17/07/2026", "dataConcl": "24/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-27", "project": "Backoffice", "type": "Task", "summary": "Estudo de e-mails enviados pelas plataformas do ecossistema STLFlix", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/07/2026 14:55:15", "dataInicio": "23/07/2026", "dataConcl": "23/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-25", "project": "Backoffice", "type": "Story", "summary": "[Drop] Video_thumbnail em português por idioma no menu", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "Jonas Tolentino", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": "Inovação", "parent": null, "created": "01/07/2026 16:12:04", "dataInicio": "16/07/2026", "dataConcl": "21/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-24", "project": "Backoffice", "type": "Story", "summary": "[Produto] Thumbnail em multi idioma no produto", "assignee": "Jonas Tolentino", "reporter": "João Gonzalez", "developer": "Jonas Tolentino", "tester": "Andre Bisewski", "status": "Code Review", "stage": "Em dev", "tipo": "Melhoria", "parent": null, "created": "01/07/2026 16:08:50", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-21", "project": "Backoffice", "type": "Task", "summary": "Atualização de JS de ativação", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "19/05/2026 16:06:33", "dataInicio": "21/05/2026", "dataConcl": "01/06/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "BACK-20", "project": "Backoffice", "type": "Task", "summary": "Links da plataforma", "assignee": "Andre Bisewski", "reporter": "Ray Lima", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "11/05/2026 11:44:28", "dataInicio": "19/05/2026", "dataConcl": "20/05/2026", "intercom": false, "epic": false, "priority": "Highest"}, {"key": "BACK-19", "project": "Backoffice", "type": "Task", "summary": "Liberar acesso ao backoffice", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "13/04/2026 14:36:57", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-18", "project": "Backoffice", "type": "Task", "summary": "[Melhoria] Limite de acesso admin no Backend do Flix", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "09/04/2026 14:36:22", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-17", "project": "Backoffice", "type": "Task", "summary": "[Solicitações] Clone – [ASAAS] Verificar Integração do ASAAS para criações de contas no FLIX e AI", "assignee": "João Gonzalez", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "07/04/2026 14:01:23", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-12", "project": "Backoffice", "type": "Bug", "summary": "[BACK-STLFLIX] Duplicidade de Contas no Painel STLFLIX", "assignee": "Caroline Araújo da Silva", "reporter": "Caroline Araújo da Silva", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": "Sustentação", "parent": null, "created": "06/04/2026 13:19:43", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-10", "project": "Backoffice", "type": "Task", "summary": "Atualização de links de afiliado – Substituição de colaborador", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "25/03/2026 11:31:15", "dataInicio": null, "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "normal"}, {"key": "BACK-7", "project": "Backoffice", "type": "Story", "summary": "Aterar padrão de data - PT-BR", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Marcelo Augusto", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "BACK-2", "created": "16/03/2026 16:15:34", "dataInicio": "09/04/2026", "dataConcl": "21/04/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-5", "project": "Backoffice", "type": "Story", "summary": "Criar botões BambuLab separados por tipo de impressão", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": "BACK-2", "created": "16/03/2026 16:09:52", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "BACK-3", "project": "Backoffice", "type": "Story", "summary": "Suportar upload de arquivos grandes no backend - acima de 1.4 GB", "assignee": "Marcelo Augusto", "reporter": "João Gonzalez", "developer": "João Gonzalez", "tester": "Marcelo Augusto", "status": "Done", "stage": "Concluído", "tipo": null, "parent": "BACK-2", "created": "16/03/2026 16:03:07", "dataInicio": null, "dataConcl": "18/03/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-47", "project": "STL Academy", "type": "Story", "summary": "Transferencia de acessos", "assignee": "Andre Bisewski", "reporter": "Alison Oliveira Santos Costa", "developer": "Andre Bisewski", "tester": null, "status": "Pronta p/ teste", "stage": "Em dev", "tipo": "Sustentação", "parent": null, "created": "06/08/2026 15:23:33", "dataInicio": "06/08/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-46", "project": "STL Academy", "type": "Task", "summary": "Formulário do STL Academy cria conversas no Intercom sem vínculo com o usuário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "05/08/2026 15:30:53", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-44", "project": "STL Academy", "type": "Task", "summary": "[ACADEMY] Criação do Checklist | ENG", "assignee": "Michel Angelo", "reporter": "João Crescioni", "developer": null, "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-45", "created": "22/06/2026 14:53:54", "dataInicio": null, "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-43", "project": "STL Academy", "type": "Story", "summary": "[Academy] Checklist academy | PT BR", "assignee": "Michel Angelo", "reporter": "João Gonzalez", "developer": "João Crescioni", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": "BACK-45", "created": "18/06/2026 10:57:35", "dataInicio": null, "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-42", "project": "STL Academy", "type": "Story", "summary": "Redesign Estratégico Cursos e STLACADEMY", "assignee": "João Crescioni", "reporter": "Michel Angelo", "developer": "Michel Angelo", "tester": null, "status": "Em design", "stage": "Em design", "tipo": "Inovação", "parent": "FLIX-305", "created": "16/07/2026 13:25:10", "dataInicio": "16/07/2026", "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-41", "project": "STL Academy", "type": "Bug", "summary": "[Header] Problemas de navegação no header da STL Academy", "assignee": "Andre Bisewski", "reporter": "João Gonzalez", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-51", "created": "04/08/2026 10:21:08", "dataInicio": "04/08/2026", "dataConcl": "06/08/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-40", "project": "STL Academy", "type": "Bug", "summary": "[Intercom] Vivendo de Impressão 3D não aparecendo", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "29/07/2026 15:27:04", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "ACADEMY-37", "project": "STL Academy", "type": "Task", "summary": "Formulário do STL Academy cria conversas no Intercom sem vínculo com o usuário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Melhoria", "parent": null, "created": "27/07/2026 10:56:58", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-36", "project": "STL Academy", "type": "Task", "summary": "Formulário do STL Academy cria conversas no Intercom sem vínculo com o usuário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "27/07/2026 10:56:08", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-35", "project": "STL Academy", "type": "Task", "summary": "Formulário do STL Academy cria conversas no Intercom sem vínculo com o usuário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Melhoria", "parent": null, "created": "27/07/2026 10:55:11", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-34", "project": "STL Academy", "type": "Story", "summary": "Criação de ambiente de aulas ao vivo (aniversário)", "assignee": "Alison Oliveira Santos Costa", "reporter": "Alison Oliveira Santos Costa", "developer": null, "tester": null, "status": "Backlog", "stage": "Backlog", "tipo": null, "parent": null, "created": "27/07/2026 10:49:14", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "High"}, {"key": "ACADEMY-33", "project": "STL Academy", "type": "Story", "summary": "[Academy] Nova Header STLAcademy", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": null, "parent": "BACK-51", "created": "27/07/2026 09:22:41", "dataInicio": null, "dataConcl": null, "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-32", "project": "STL Academy", "type": "Task", "summary": "Formulário do STL Academy cria conversas no Intercom sem vínculo com o usuário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "23/07/2026 15:57:06", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-31", "project": "STL Academy", "type": "Task", "summary": "Formulário do STL Academy cria conversas no Intercom sem vínculo com o usuário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Em análise", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "22/07/2026 13:57:13", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-30", "project": "STL Academy", "type": "Task", "summary": "Aula duplicada na STLACADEMY", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "22/07/2026 11:39:55", "dataInicio": "22/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-29", "project": "STL Academy", "type": "Task", "summary": "Formulário do STL Academy cria conversas no Intercom sem vínculo com o usuário", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Aguardado suporte", "stage": "Análise técnica", "tipo": "Sustentação", "parent": null, "created": "21/07/2026 11:05:41", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-24", "project": "STL Academy", "type": "Story", "summary": "[Intercom] Campo E-mail no academy", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": null, "parent": null, "created": "20/07/2026 10:13:00", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "ACADEMY-23", "project": "STL Academy", "type": "Task", "summary": "[Intercom] Campo E-mail no academy", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 10:12:19", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "ACADEMY-22", "project": "STL Academy", "type": "Task", "summary": "[Intercom] Campo E-mail no academy", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 10:11:02", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "ACADEMY-21", "project": "STL Academy", "type": "Task", "summary": "[Intercom] Campo E-mail no academy", "assignee": "João Gonzalez", "reporter": "João Gonzalez", "developer": null, "tester": null, "status": "Refinamento de negócio", "stage": "Em produto", "tipo": "Sustentação", "parent": null, "created": "20/07/2026 10:09:39", "dataInicio": null, "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "ACADEMY-20", "project": "STL Academy", "type": "Task", "summary": "[Intercom] Cursos não liberados após upgrade de plano aniversário", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": null, "created": "10/07/2026 19:25:44", "dataInicio": "15/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "normal"}, {"key": "ACADEMY-19", "project": "STL Academy", "type": "Story", "summary": "[Intercom] Problema ao acessar vídeos dos cursos no PC", "assignee": "Caroline Araújo da Silva", "reporter": "João Gonzalez", "developer": "Caroline Araújo da Silva", "tester": null, "status": "Done", "stage": "Concluído", "tipo": null, "parent": null, "created": "09/07/2026 14:29:55", "dataInicio": "10/07/2026", "dataConcl": null, "intercom": true, "epic": false, "priority": "High"}, {"key": "ACADEMY-18", "project": "STL Academy", "type": "Task", "summary": "URLs para GetDemo | STLACADEMY", "assignee": "Caroline Araújo da Silva", "reporter": "João Crescioni", "developer": "Caroline Araújo da Silva", "tester": "Caroline Araújo da Silva", "status": "Done", "stage": "Concluído", "tipo": "Sustentação", "parent": "BACK-46", "created": "30/06/2026 19:03:56", "dataInicio": "03/07/2026", "dataConcl": "03/07/2026", "intercom": false, "epic": false, "priority": "Medium"}, {"key": "ACADEMY-17", "project": "STL Academy", "type": "Story", "summary": "[ACADEMY] Ajuste redirecionamento de Compra dos Cursos", "assignee": "Andre Bisewski", "reporter": "Caroline Araújo da Silva", "developer": "Andre Bisewski", "tester": "Andre Bisewski", "status": "Done", "stage": "Concluído", "tipo": "Melhoria", "parent": null, "created": "17/06/2026 14:24:52", "dataInicio": "18/06/2026", "dataConcl": "19/06/2026", "intercom": false, "epic": false, "priority": "High"}];

const STAGES = ["Backlog", "Em design", "Em produto", "Análise técnica", "Pronta pra dev", "Em dev", "Em rollout", "Concluído"];
// Produtos conhecidos: definem a ordem e as cores. Os produtos de verdade vêm
// dos épicos/tarefas da planilha (useProducts) — um projeto novo no Jira, como
// Custom ou Automações, entra sozinho no fim, com cor automática.
const PRODUCTS = ["STLFLIX", "STL IA", "STL Seller", "STL Loja", "Backoffice", "STL Academy"];
// Todos os projetos do Jira (nomes como estão lá) — opções do filtro de um
// projeto deste app, mesmo antes de a planilha dele ter sido puxada.
const JIRA_PROJECTS = [...PRODUCTS, "Custom", "ProductOps", "Dados", "Infra", "Tarefas"];

const EXTRA_PRODUCT_COLORS = ["#0f9fa8", "#c28a00", "#d6409f", "#3e7bfa", "#7c8a14", "#a35bd1"];
const NAMED_PRODUCT_COLORS = { "Custom": "#0f9fa8", "Automações": "#c28a00", "Automacoes": "#c28a00", "Empresa": "#475467" };
// "Produto" de objetivos e KRs da empresa toda (ex.: faturamento de R$ 100 mi) —
// não existe no Jira, por isso não aparece no Roadmap nem nas Análises.
const COMPANY_PRODUCT = "Empresa";
/** PRODUCT_STYLE que nunca devolve undefined: produto sem cor ganha uma da
    paleta extra, sempre a mesma para o mesmo nome. */
function withProductFallback(styles, dark) {
  const cache = {};
  return new Proxy(styles, {
    get(target, name) {
      if (typeof name !== "string" || name in target) return target[name];
      if (!cache[name]) {
        let h = 5381;
        for (const ch of name) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
        const c = NAMED_PRODUCT_COLORS[name] || EXTRA_PRODUCT_COLORS[h % EXTRA_PRODUCT_COLORS.length];
        cache[name] = { primary: c, subtle: `${c}24`, text: dark ? "#e6e6e6" : c };
      }
      return cache[name];
    },
  });
}
const LAYERS = ["Inovação", "Melhoria", "Sustentação", "Sem classificação"];
/** Chave da linha "Sem responsável" na visão do Gantt por responsável. */
const NO_ASSIGNEE = "__sem_responsavel__";
/** Opções do campo "Tipo de entrega" do Jira (o mesmo vocabulário das camadas, sem "Sem classificação"). */
const TIPOS_ENTREGA = LAYERS.filter((l) => l !== "Sem classificação");
const ACTIVE_STAGES = ["Em design", "Em produto", "Análise técnica", "Pronta pra dev", "Em dev", "Em rollout"];
const NOW_DATE = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
function todayMidnight() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
// NOW_DATE só é calculado uma vez, quando o bundle carrega — numa aba deixada
// aberta de um dia pro outro ele fica parado no dia antigo (é o que fazia a
// linha pontilhada do Gantt não acompanhar o dia atual em produção). Esse hook
// reavalia a data e só causa um re-render quando o dia realmente muda.
function useNow() {
  const [now, setNow] = useState(todayMidnight);
  useEffect(() => {
    const tick = () => setNow((prev) => {
      const next = todayMidnight();
      return next.getTime() === prev.getTime() ? prev : next;
    });
    const interval = setInterval(tick, 60000);
    window.addEventListener("focus", tick);
    return () => { clearInterval(interval); window.removeEventListener("focus", tick); };
  }, []);
  return now;
}

/* =====================================================================
   TOKENS — Design Tokens STLFLIX v5.3, modo dark e modo light
   ===================================================================== */

const TOKENS = {
  dark: {
    T: { bg0: "#090a0a", bg1: "#15191d", bg2: "#1c2126", border1: "#15191d", border2: "#272c31", borderStrong: "#75797d", ink0: "#fafafa", ink1: "#929699", ink2: "#5c6166", cardShadow: "none" },
    PRODUCT_STYLE: withProductFallback({
      "STLFLIX":    { primary: "#5166e6", subtle: "rgba(81,102,230,0.14)",  text: "#b8d3ff" },
      "STL IA":     { primary: "#ad54ff", subtle: "rgba(173,84,255,0.14)", text: "#edb4ff" },
      "STL Seller": { primary: "#00955a", subtle: "rgba(0,149,90,0.16)",   text: "#98d4af" },
      "STL Academy":{ primary: "#f54300", subtle: "rgba(245,67,0,0.14)",   text: "#ffab84" },
      "STL Loja":   { primary: "#e5484d", subtle: "rgba(229,72,77,0.16)", text: "#ffb4b6" },
      "Backoffice": { primary: "#8b8b8d", subtle: "rgba(139,139,141,0.14)",text: "#c7c7c9" },
    }, true),
    TIPO_STYLE: {
      "Inovação":          { dot: "#8ea9f4", text: "#c3d1fb", subtle: "rgba(142,169,244,0.14)" },
      "Melhoria":          { dot: "#82d9a8", text: "#bdeed3", subtle: "rgba(130,217,168,0.14)" },
      "Sustentação":       { dot: "#f29999", text: "#fbcaca", subtle: "rgba(242,153,153,0.14)" },
      "Sem classificação": { dot: "#b3b3b8", text: "#d6d6d9", subtle: "rgba(179,179,184,0.12)" },
    },
    stageBarColor: "#5166e6", stageDoneColor: "#00aa6c", highlightColor: "#fc2d37", neutralBarColor: "#75797d",
    lineCreated: "#5166e6", lineDone: "#00aa6c",
    reporterColor: "#ff6d82", devColor: "#5166e6", testerColor: "#00aa6c",
    insightBg: "rgba(81,102,230,0.08)", insightBorder: "rgba(81,102,230,0.25)", insightText: "#dbe2ff",
  },
  light: {
    T: { bg0: "#fefefe", bg1: "#f4f4f4", bg2: "#e8e8e8", border1: "#f0f0ee", border2: "#e2e1dc", borderStrong: "#b9b9bb", ink0: "#0e0e0f", ink1: "#5d5d60", ink2: "#8b8b8d", cardShadow: "0 1px 2px rgba(14,17,20,0.05)" },
    PRODUCT_STYLE: withProductFallback({
      "STLFLIX":    { primary: "#5166e6", subtle: "rgba(81,102,230,0.10)",  text: "#3d4ad4" },
      "STL IA":     { primary: "#ad54ff", subtle: "rgba(173,84,255,0.10)", text: "#9536e7" },
      "STL Seller": { primary: "#00955a", subtle: "rgba(0,149,90,0.12)",   text: "#00955a" },
      "STL Academy":{ primary: "#f54300", subtle: "rgba(245,67,0,0.10)",   text: "#d71e00" },
      "STL Loja":   { primary: "#e5484d", subtle: "rgba(229,72,77,0.12)", text: "#c5282d" },
      "Backoffice": { primary: "#8b8b8d", subtle: "rgba(139,139,141,0.12)",text: "#5d5d60" },
    }, false),
    TIPO_STYLE: {
      "Inovação":          { dot: "#8ea9f4", text: "#4256c4", subtle: "rgba(142,169,244,0.14)" },
      "Melhoria":          { dot: "#5fbf8c", text: "#2f8f5f", subtle: "rgba(95,191,140,0.14)" },
      "Sustentação":       { dot: "#e08585", text: "#c14848", subtle: "rgba(224,133,133,0.12)" },
      "Sem classificação": { dot: "#a8a8ac", text: "#6b6b70", subtle: "rgba(168,168,172,0.12)" },
    },
    stageBarColor: "#5166e6", stageDoneColor: "#009155", highlightColor: "#de001b", neutralBarColor: "#b9b9bb",
    lineCreated: "#5166e6", lineDone: "#009155",
    reporterColor: "#d94f75", devColor: "#5166e6", testerColor: "#009155",
    insightBg: "rgba(81,102,230,0.06)", insightBorder: "rgba(81,102,230,0.22)", insightText: "#2d35b3",
  },
};

const ThemeCtx = createContext(null);
function useTheme() { return useContext(ThemeCtx); }

/* =====================================================================
   DADOS — contexto com epics/tasks ao vivo + sincronização com o Jira
   ===================================================================== */

const JIRA_BASE_URL = "https://joaogonzalezstlflix.atlassian.net";
function jiraUrl(key) { return `${JIRA_BASE_URL}/browse/${key}`; }
const DATA_OVERRIDE_KEY = "jira-data-override-v1";

// `resumo` é escrito à mão no seed (ver commit efd899f) e não vem da planilha
// nem do sync — sem isso, qualquer dado carregado do storage (override salvo
// antes do campo existir, ou vindo de um sync novo) apaga o resumo em produção.
const RESUMO_BY_KEY = Object.fromEntries(EPICS_SEED_INITIAL.filter((e) => e.resumo).map((e) => [e.key, e.resumo]));
/** Épico concluído sem "Data Concluído" na planilha herda a data da última
    issue dele (parent) que foi concluída. */
function withEpicDoneDates(epicsList, issues) {
  const lastDone = {};
  issues.forEach((t) => {
    const d = t.parent && parseBRDate(t.dataConcl);
    if (d && (!lastDone[t.parent] || d > lastDone[t.parent].date)) lastDone[t.parent] = { date: d, str: t.dataConcl };
  });
  return epicsList.map((e) => (e.dataConcl || !isEpicDone(e) || !lastDone[e.key] ? e : { ...e, dataConcl: lastDone[e.key].str, dataConclFromIssues: true }));
}

function withResumoFallback(epicsList) {
  return epicsList.map((e) => (e.resumo ? e : (RESUMO_BY_KEY[e.key] ? { ...e, resumo: RESUMO_BY_KEY[e.key] } : e)));
}

const STAGE_MAP_JS = {
  "Backlog": "Backlog", "Candidato Próximo Trimestre": "Backlog",
  "Em design": "Em design", "Design ready": "Em design",
  "Refinamento de negócio": "Em produto", "Em análise": "Em produto", "Handoff": "Em produto",
  "Em refinamento Técnico": "Análise técnica", "Aguardado suporte": "Análise técnica",
  "Pronto P/ DEV": "Pronta pra dev", "Fila da Sprint": "Pronta pra dev", "Fila da sprint UX": "Pronta pra dev",
  "Em DEV": "Em dev", "Code Review": "Em dev", "Em testes": "Em dev", "Pronto P/ Deploy": "Em dev", "Pronta p/ teste": "Em dev",
  "Em rollout": "Em rollout", "Done": "Concluído",
};
const EXCLUDE_STATUS_JS = new Set(["Cancelado", "Arquivado"]);
/** Etapa do Roadmap para um status do Jira (null se o status não tem etapa). */
const stageOfStatus = (status) => STAGE_MAP_JS[status] || null;
const EXCLUDE_PROJECTS_JS = new Set(["Infra", "Dados"]);

// Normaliza pra "DD/MM/AAAA HH:MM:SS" — o Apps Script pode mandar a data já
// formatada ou, se a conversão de Date lá dentro falhar, como ISO UTC
// ("2026-08-07T18:06:01.000Z"); aqui aceitamos os dois formatos.
function normalizeDateStr(v) {
  const s = (v == null ? "" : String(v)).trim();
  if (!s) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return s;
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Nome de projeto do Jira sem acento nem caixa — "Automação" = "automacao". */
const normProject = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/** `only`: projetos do Jira que o workspace puxa (Set de nomes normalizados).
    Quando definido, vale só ele — inclusive para projetos que o padrão exclui,
    como Dados. */
function transformIssueRow(r, only = null) {
  const proj = (r["Project"] || "").trim();
  const status = (r["Status"] || "").trim();
  if (only ? !only.has(normProject(proj)) : EXCLUDE_PROJECTS_JS.has(proj)) return null;
  if (EXCLUDE_STATUS_JS.has(status) || !r["Key"]) return null;
  const issueType = (r["Issue Type"] || "").trim();
  const isEpic = issueType === "Epic";
  const stage = STAGE_MAP_JS[status] || null;
  const summary = (r["Summary"] || "").trim();
  return {
    key: r["Key"].trim(), project: proj, type: issueType,
    summary,
    assignee: (r["Assignee"] || "").trim() || null,
    reporter: (r["Reporter"] || "").trim() || null,
    developer: (r["Desenvolvedor"] || "").trim() || null,
    tester: (r["Quem testou"] || "").trim() || null,
    parent: (r["parent"] || "").trim() || null,
    status, stage,
    tipo: (r["Tipo de entrega"] || "").trim() || null,
    created: normalizeDateStr(r["Created"]),
    dataInicio: normalizeDateStr(r["Data de início "] || r["Data de início"]),
    dataConcl: normalizeDateStr(r["Data Concluído"]),
    intercom: summary.includes("[Intercom]"),
    epic: isEpic,
    priority: (r["Priority"] || "").trim() || null,
  };
}

const DataCtx = createContext(null);
function useData() { return useContext(DataCtx); }

function DataProvider({ children }) {
  const { canWriteShared, canCreateCard, ownsCard, user } = useAuth();
  const { current: currentWs } = useWorkspaces();
  const jiraProjectsRef = useRef(null);
  jiraProjectsRef.current = currentWs && currentWs.jiraProjects && currentWs.jiraProjects.length ? new Set(currentWs.jiraProjects.map(normProject)) : null;
  // Os dados embutidos são do STLFLIX: projeto novo começa vazio até ter planilha.
  const [epics, setEpics] = useState(() => (isDefaultWorkspace() ? EPICS_SEED_INITIAL : []));
  const [tasks, setTasks] = useState(() => (isDefaultWorkspace() ? TASKS_SEED_INITIAL : []));
  const [lastSync, setLastSync] = useState(null);
  const [syncStatus, setSyncStatus] = useState("idle"); // idle | loading | error
  const [syncError, setSyncError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await storage.get(DATA_OVERRIDE_KEY, true);
        if (res && res.value) {
          const saved = JSON.parse(res.value);
          if (saved.epics) setEpics(withResumoFallback(saved.epics));
          if (saved.tasks) setTasks(saved.tasks);
          if (saved.syncedAt) setLastSync(saved.syncedAt);
        }
      } catch (e) {}
    })();
  }, []);

  // Estado de agendamento do Roadmap (posições no Gantt, fila, épicos
  // criados à mão) mora aqui, não em RoadmapScreen, porque o drawer de épico
  // é o mesmo em Projetos e Roadmap — as duas telas precisam ler e escrever
  // o mesmo estado pra abrir/editar o card der onde vier.
  //
  // A fonte da verdade é o servidor (`/api/roadmap`, Redis): todo mundo vê as
  // mesmas mudanças. `roadmapMode` diz de onde o estado veio:
  //   loading         — ainda buscando
  //   server          — compartilhado; cada mudança vai pro servidor como diff
  //   needs-migration — servidor ainda vazio; o super envia os dados deste navegador
  //   local           — servidor indisponível (ex.: dev sem Redis): só neste navegador
  const [positions, setPositions] = useState({});
  const [customEpics, setCustomEpics] = useState([]);
  const [prioOrder, setPrioOrder] = useState([]);
  const [filaProdutoOrder, setFilaProdutoOrder] = useState([]);
  const [filaUxOrder, setFilaUxOrder] = useState([]);
  const [roadmapSaving, setRoadmapSaving] = useState(false);
  const [roadmapMode, setRoadmapMode] = useState("loading");
  const [roadmapError, setRoadmapError] = useState(null);
  const [roadmapLoaded, setRoadmapLoaded] = useState(false);
  const [localSummary, setLocalSummary] = useState(null);
  // O que o servidor registrou sobre épicos do Jira alterados por aqui (nome novo,
  // cancelado) — vale por cima da planilha até ela sincronizar com o Jira.
  const [epicOverrides, setEpicOverrides] = useState({});
  const epicsView = useMemo(() => withEpicDoneDates(applyEpicOverrides(epics, epicOverrides, Date.now(), stageOfStatus), tasks || []), [epics, epicOverrides, tasks]);
  // Renomear/cancelar vale para qualquer issue: o override também cobre as tarefas.
  const tasksView = useMemo(() => applyEpicOverrides(tasks || [], epicOverrides, Date.now(), stageOfStatus), [tasks, epicOverrides]);
  // Escrita no Jira ligada? (JIRA_EMAIL/JIRA_API_TOKEN no servidor) — null = ainda não sei.
  const [jiraConfigured, setJiraConfigured] = useState(null);
  const jiraConfiguredRef = useRef(null);
  jiraConfiguredRef.current = jiraConfigured;
  useEffect(() => {
    let alive = true;
    jiraApi.status().then((v) => { if (alive) setJiraConfigured(v); });
    return () => { alive = false; };
  }, []);

  const roadmapModeRef = useRef("loading");
  const serverRef = useRef({ state: null, rev: 0, snapshotAt: null });
  const pendingRef = useRef(0);
  const projetosStatusRef = useRef({});
  const latestRef = useRef({});
  latestRef.current = { positions, customEpics, prioOrder, filaProdutoOrder, filaUxOrder, lastSync, canWriteShared };

  const setMode = useCallback((m) => { roadmapModeRef.current = m; setRoadmapMode(m); }, []);

  const adoptState = useCallback((st) => {
    setPositions(st.positions || {});
    setCustomEpics(st.customEpics || []);
    setPrioOrder(st.prioOrder || []);
    setFilaProdutoOrder(st.filaProdutoOrder || []);
    setFilaUxOrder(st.filaUxOrder || []);
    setEpicOverrides(st.epicOverrides || {});
  }, []);

  const readLocalRoadmap = useCallback(async () => {
    try {
      const res = await storage.get(ROADMAP_STORAGE_KEY);
      if (res && res.value) {
        const saved = JSON.parse(res.value);
        return {
          positions: saved.positions || {},
          customEpics: saved.customEpics || [],
          prioOrder: saved.prioOrder || [],
          // migração: a fila era única (Produto e UX misturados); dado antigo
          // vira a fila de Produto, e UX começa vazia.
          filaProdutoOrder: saved.filaProdutoOrder || saved.filaOrder || [],
          filaUxOrder: saved.filaUxOrder || [],
        };
      }
    } catch (e) {}
    return null;
  }, []);

  // Espelho local: no modo servidor guarda a última versão vista, e é dele que o
  // super consegue re-enviar tudo se um dia o Redis for zerado.
  const writeLocalRoadmap = useCallback(async (st) => {
    try { await storage.set(ROADMAP_STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
  }, []);

  const resyncFromServer = useCallback(async () => {
    const r = await roadmapStore.fetchState();
    if (r.kind === "ok") {
      serverRef.current = { state: r.state, rev: r.rev, snapshotAt: r.snapshotAt };
      adoptState(r.state);
      writeLocalRoadmap(r.state);
    }
  }, [adoptState, writeLocalRoadmap]);

  // Dados da planilha (épicos/tarefas do último "Atualizar") também são do
  // servidor: sem isso só o navegador do super veria o que ele sincronizou.
  const applySnapshot = useCallback(async (snapshotAt) => {
    if (!snapshotAt || latestRef.current.lastSync === snapshotAt) return;
    const snap = await roadmapStore.fetchSnapshot();
    if (!snap) return;
    setEpics(withResumoFallback(snap.epics));
    setTasks(snap.tasks);
    setLastSync(snap.syncedAt);
    try { await storage.set(DATA_OVERRIDE_KEY, JSON.stringify({ epics: snap.epics, tasks: snap.tasks, syncedAt: snap.syncedAt })); } catch (e) {}
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res2 = await storage.get("fila-projetos-order-v2");
        if (res2 && res2.value) projetosStatusRef.current = JSON.parse(res2.value).status || {};
      } catch (e) {}

      const r = await roadmapStore.fetchState();
      if (!alive) return;
      if (r.kind === "ok") {
        serverRef.current = { state: r.state, rev: r.rev, snapshotAt: r.snapshotAt };
        adoptState(r.state);
        writeLocalRoadmap(r.state);
        setMode("server");
        applySnapshot(r.snapshotAt);
      } else if (r.kind === "empty") {
        // Servidor ainda sem Roadmap: nada é enviado sozinho. O super vê o que
        // este navegador tem e escolhe enviar (ou importa um backup).
        const local = await readLocalRoadmap();
        const hasLocal = !!local && (Object.keys(local.positions).length > 0 || local.customEpics.length > 0);
        setLocalSummary(hasLocal ? summarizeRoadmap(local) : null);
        adoptState(hasLocal && latestRef.current.canWriteShared ? local : emptyRoadmap());
        setMode("needs-migration");
        applySnapshot(r.snapshotAt);
      } else {
        // servidor indisponível (ex.: dev local sem Redis) — comportamento antigo
        const local = await readLocalRoadmap();
        adoptState(local || emptyRoadmap());
        setMode("local");
      }
      setRoadmapLoaded(true);
    })();
    return () => { alive = false; };
  }, [adoptState, applySnapshot, readLocalRoadmap, setMode, writeLocalRoadmap]);

  // Quem abre o app depois vê o que os outros mudaram: relê ao voltar pra aba e
  // a cada 45s. Não aplica nada enquanto há gravação em andamento.
  const refreshFromServer = useCallback(async () => {
    const mode = roadmapModeRef.current;
    if ((mode !== "server" && mode !== "needs-migration") || pendingRef.current > 0) return;
    const r = await roadmapStore.fetchState();
    if (pendingRef.current > 0) return;
    if (r.kind === "ok") {
      if (mode === "needs-migration") setMode("server"); // alguém migrou
      if (r.rev !== serverRef.current.rev || mode === "needs-migration") {
        serverRef.current = { state: r.state, rev: r.rev, snapshotAt: r.snapshotAt };
        adoptState(r.state);
        writeLocalRoadmap(r.state);
      }
      applySnapshot(r.snapshotAt);
    } else if (r.kind === "empty") {
      applySnapshot(r.snapshotAt);
    }
  }, [adoptState, applySnapshot, setMode, writeLocalRoadmap]);

  useEffect(() => {
    if (!roadmapLoaded) return undefined;
    const onVisible = () => { if (document.visibilityState === "visible") refreshFromServer(); };
    const id = setInterval(refreshFromServer, 45000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [roadmapLoaded, refreshFromServer]);

  useEffect(() => {
    if (!roadmapError) return undefined;
    const id = setTimeout(() => setRoadmapError(null), 12000);
    return () => clearTimeout(id);
  }, [roadmapError]);

  const persistRoadmap = useCallback(async (nextPositions, nextCustom, nextPrioOrder, nextFilaProdutoOrder, nextFilaUxOrder) => {
    const next = { positions: nextPositions, customEpics: nextCustom, prioOrder: nextPrioOrder, filaProdutoOrder: nextFilaProdutoOrder, filaUxOrder: nextFilaUxOrder };
    const mode = roadmapModeRef.current;
    if (mode === "local") {
      setRoadmapSaving(true);
      await writeLocalRoadmap(next);
      setRoadmapSaving(false);
      return;
    }
    if (mode !== "server") {
      setRoadmapError("O Roadmap ainda não está no servidor — veja o aviso no topo da tela antes de editar.");
      return;
    }
    const diff = diffRoadmap(serverRef.current.state, next);
    if (isEmptyDiff(diff)) return;

    pendingRef.current += 1;
    setRoadmapSaving(true);
    const r = await roadmapStore.patch(diff);
    pendingRef.current -= 1;
    if (r.ok) {
      serverRef.current = { ...serverRef.current, state: r.state, rev: r.rev };
      setRoadmapError(null);
      // traz junto o que outras pessoas mudaram nesse meio-tempo
      if (pendingRef.current === 0) { adoptState(r.state); writeLocalRoadmap(r.state); }
    } else {
      setRoadmapError(r.message || "Não foi possível salvar no servidor.");
      if (pendingRef.current === 0) await resyncFromServer(); // volta ao que o servidor tem
    }
    if (pendingRef.current === 0) setRoadmapSaving(false);
  }, [adoptState, resyncFromServer, writeLocalRoadmap]);

  // Colocação automática no Gantt: épico "Pronto P/ DEV" sem posição salva entra
  // na camada do produto, semana 0. No servidor só o super grava isso (e só se a
  // chave ainda não existe, pra nunca atropelar uma escolha manual de outra pessoa).
  useEffect(() => {
    if (!roadmapLoaded) return;
    const mode = roadmapModeRef.current;
    if (mode === "loading" || mode === "needs-migration") return;
    if (mode === "server" && !latestRef.current.canWriteShared) return;
    const cur = latestRef.current;
    const adds = {};
    epicsView.forEach((ep) => {
      if (Object.prototype.hasOwnProperty.call(cur.positions, ep.key)) return; // respeita escolha manual, mesmo remoção explícita
      const status = projetosStatusRef.current[ep.key] || ep.status;
      if (status === "Pronto P/ DEV") adds[ep.key] = { roadmapLane: ep.project, startWeek: 0, durationWeeks: 2 };
    });
    if (!Object.keys(adds).length) return;
    setPositions((prev) => ({ ...adds, ...prev }));
    if (mode === "local") {
      persistRoadmap({ ...adds, ...cur.positions }, cur.customEpics, cur.prioOrder, cur.filaProdutoOrder, cur.filaUxOrder);
      return;
    }
    (async () => {
      pendingRef.current += 1;
      const r = await roadmapStore.patch({ positionsIfAbsent: adds });
      pendingRef.current -= 1;
      if (r.ok) {
        serverRef.current = { ...serverRef.current, state: r.state, rev: r.rev };
        if (pendingRef.current === 0) { adoptState(r.state); writeLocalRoadmap(r.state); }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [epicsView, roadmapLoaded, roadmapMode]);

  // Primeira carga do servidor (só super): usa o Roadmap deste navegador, ou um
  // backup .json importado, e leva junto os dados da planilha já sincronizados.
  const migrateToServer = useCallback(async (stateOverride) => {
    if (!latestRef.current.canWriteShared) return { ok: false, message: "Só o superusuário pode migrar o Roadmap." };
    const state = stateOverride || (await readLocalRoadmap());
    if (!state) return { ok: false, message: "Não há dados do Roadmap neste navegador." };
    let snapshot = null;
    try {
      const res = await storage.get(DATA_OVERRIDE_KEY);
      if (res && res.value) {
        const o = JSON.parse(res.value);
        if (Array.isArray(o.epics) && Array.isArray(o.tasks)) snapshot = { epics: o.epics, tasks: o.tasks, syncedAt: o.syncedAt };
      }
    } catch (e) {}
    const r = await roadmapStore.seed(state, snapshot);
    if (!r.ok) {
      if (r.code === "already-initialized") {
        await resyncFromServer();
        setMode("server");
        return { ok: false, message: "O Roadmap já estava no servidor — carreguei a versão de lá." };
      }
      return { ok: false, message: r.message };
    }
    serverRef.current = { state: r.state, rev: r.rev, snapshotAt: r.snapshotAt };
    adoptState(r.state);
    writeLocalRoadmap(r.state);
    setMode("server");
    setRoadmapError(null);
    return { ok: true };
  }, [adoptState, readLocalRoadmap, resyncFromServer, setMode, writeLocalRoadmap]);

  const allEpicsWithCustom = useMemo(() => mergeCustomEpics(epicsView, customEpics), [epicsView, customEpics]);
  // Tarefas também entram: dá para agendar tarefa no Gantt (e o gate de dono precisa achá-la).
  const byKeyWithCustom = useMemo(() => Object.fromEntries([...(tasks || []), ...allEpicsWithCustom].map((e) => [e.key, e])), [allEpicsWithCustom, tasks]);

  // Choke point de toda mudança de posição (drop no Gantt, resize, remover,
  // "Gantt", e o Salvar do drawer para épico da planilha): um único gate cobre
  // todos, então nenhum caminho novo passa por fora sem alguém notar.
  const updatePosition = useCallback((key, patch) => {
    if (!ownsCard(byKeyWithCustom[key])) return;
    setPositions((prev) => {
      const next = { ...prev, [key]: { ...(prev[key] || { roadmapLane: null, startWeek: null, durationWeeks: 2 }), ...patch } };
      persistRoadmap(next, customEpics, prioOrder, filaProdutoOrder, filaUxOrder);
      return next;
    });
  }, [persistRoadmap, customEpics, prioOrder, filaProdutoOrder, filaUxOrder, ownsCard, byKeyWithCustom]);

  const addEpic = useCallback(() => {
    if (!canCreateCard) return null;
    const key = `NOVO-${Date.now().toString().slice(-6)}`;
    // `createdBy` é o dono do card: é ele que faz `ownsCard` distinguir "meu card"
    // de "card de outro" — e um épico da planilha, que nunca passa por aqui, não
    // tem dono nenhum e por isso é só do super.
    const novo = { key, project: null, summary: "Novo épico", assignee: null, reporter: null, status: "Rascunho", tipo: null, created: null, priority: null, epic: true, createdBy: user ? user.email : null };
    const nextCustom = [...customEpics, novo];
    setCustomEpics(nextCustom);
    setPositions((prev) => { const next = { ...prev, [key]: { roadmapLane: null, startWeek: null, durationWeeks: 2 } }; persistRoadmap(next, nextCustom, prioOrder, filaProdutoOrder, filaUxOrder); return next; });
    return key;
  }, [canCreateCard, user, customEpics, prioOrder, filaProdutoOrder, filaUxOrder, persistRoadmap]);

  // Resposta do servidor depois de uma operação no Jira: ele já devolve o
  // documento do Roadmap atualizado (chave nova, nome novo, épico removido).
  const applyServerDoc = useCallback((r) => {
    serverRef.current = { ...serverRef.current, state: r.state, rev: r.rev };
    adoptState(r.state);
    writeLocalRoadmap(r.state);
  }, [adoptState, writeLocalRoadmap]);

  // Excluir: rascunho local some daqui. Épico que existe no Jira é CANCELADO lá
  // (nunca excluído) e some do Roadmap.
  const deleteEpic = useCallback(async (key) => {
    if (!ownsCard(byKeyWithCustom[key])) return { ok: false, message: "Esse card não é seu." };
    if (key.startsWith("NOVO-")) {
      const nextCustom = customEpics.filter((e) => e.key !== key);
      setCustomEpics(nextCustom);
      setPositions((prev) => { const next = { ...prev }; delete next[key]; persistRoadmap(next, nextCustom, prioOrder, filaProdutoOrder, filaUxOrder); return next; });
      return { ok: true };
    }
    if (jiraConfiguredRef.current !== true) return { ok: false, message: "A integração com o Jira não está configurada — não dá pra cancelar esse épico daqui." };
    if (roadmapModeRef.current !== "server") return { ok: false, message: "O Roadmap precisa estar no servidor pra mexer no Jira." };
    const r = await jiraApi.cancelEpic({ key });
    if (!r.ok) return { ok: false, message: r.message };
    applyServerDoc(r);
    return { ok: true, cancelledKey: key };
  }, [ownsCard, byKeyWithCustom, customEpics, prioOrder, filaProdutoOrder, filaUxOrder, persistRoadmap, applyServerDoc]);

  // Salvar o drawer. Rascunho (NOVO-*) com produto escolhido e Jira ligado é
  // criado no Jira e ganha a chave real; épico do Jira com nome alterado é
  // renomeado lá. Se o Jira recusar, nada muda aqui e a mensagem volta pro drawer.
  const saveDrawer = useCallback(async (key, patch) => {
    const cur = byKeyWithCustom[key];
    if (!ownsCard(cur)) return { ok: false, message: "Esse card não é seu." };
    const jiraOn = jiraConfiguredRef.current === true;
    const position = { roadmapLane: patch.roadmapLane ?? null, startWeek: patch.startWeek ?? null, durationWeeks: patch.durationWeeks ?? 2 };
    const summary = typeof patch.summary === "string" ? patch.summary.trim() : "";

    if (key.startsWith("NOVO-")) {
      // O projeto (= onde nasce no Jira) pode ser escolhido à parte da camada do Gantt;
      // sem projeto, vale a camada. Camada de produto precisa ser a do projeto.
      const project = patch.project || position.roadmapLane || null;
      const description = typeof patch.description === "string" ? patch.description.trim() : "";
      if (position.roadmapLane && project && position.roadmapLane !== project) {
        return { ok: false, message: 'A camada precisa ser a mesma do projeto (ou "Para priorização").' };
      }
      if (jiraOn && project) {
        if (roadmapModeRef.current !== "server") return { ok: false, message: "O Roadmap precisa estar no servidor pra criar no Jira." };
        if (!summary) return { ok: false, message: "Dê um nome ao épico antes de criar no Jira." };
        const r = await jiraApi.createEpic({ key, summary, product: project, description, tipo: patch.tipo || null, assignee: patch.assignee || undefined, position, issueTypeId: patch.issueTypeId || null, parentKey: patch.parentKey || null });
        if (!r.ok) return { ok: false, message: r.message };
        applyServerDoc(r);
        if (r.warning) setRoadmapError(r.warning);
        return { ok: true, oldKey: key, newKey: r.key };
      }
      const nextCustom = customEpics.map((e) => (e.key === key ? { ...e, summary: patch.summary, project, resumo: description || null, tipo: patch.tipo || null, assignee: Object.prototype.hasOwnProperty.call(patch, "assignee") ? (patch.assignee?.displayName || null) : e.assignee } : e));
      setCustomEpics(nextCustom);
      setPositions((prev) => { const next = { ...prev, [key]: position }; persistRoadmap(next, nextCustom, prioOrder, filaProdutoOrder, filaUxOrder); return next; });
      return { ok: true };
    }

    // Nome e/ou responsável alterados: uma chamada só ao Jira.
    const changes = {};
    if (summary && summary !== cur.summary) changes.summary = summary;
    if (Object.prototype.hasOwnProperty.call(patch, "assignee") && (patch.assignee?.displayName || null) !== (cur.assignee || null)) {
      changes.assignee = patch.assignee ? { displayName: patch.assignee.displayName, accountId: patch.assignee.accountId || undefined } : null;
    }
    if (Object.keys(changes).length) {
      if (!jiraOn) return { ok: false, message: "A integração com o Jira não está configurada — não dá pra alterar nome ou responsável desse épico daqui." };
      if (roadmapModeRef.current !== "server") return { ok: false, message: "O Roadmap precisa estar no servidor pra mexer no Jira." };
      const r = await jiraApi.updateEpic({ key, ...changes });
      if (!r.ok) return { ok: false, message: r.message };
      applyServerDoc(r);
    }
    updatePosition(key, position);
    return { ok: true };
  }, [ownsCard, byKeyWithCustom, customEpics, prioOrder, filaProdutoOrder, filaUxOrder, persistRoadmap, updatePosition, applyServerDoc]);

  // Trocar só o responsável (arrastar no Gantt por responsável). `null` = sem responsável.
  // Rascunho muda só aqui; épico do Jira muda no Jira (por nome: o servidor acha a pessoa).
  const reassignEpic = useCallback(async (key, displayName) => {
    const cur = byKeyWithCustom[key];
    if (!ownsCard(cur)) { setRoadmapError("Esse card não é seu."); return { ok: false }; }
    if ((cur.assignee || null) === (displayName || null)) return { ok: true };
    if (key.startsWith("NOVO-")) {
      const nextCustom = customEpics.map((e) => (e.key === key ? { ...e, assignee: displayName || null } : e));
      setCustomEpics(nextCustom);
      persistRoadmap(positions, nextCustom, prioOrder, filaProdutoOrder, filaUxOrder);
      return { ok: true };
    }
    const fail = (message) => { setRoadmapError(message); return { ok: false, message }; };
    if (jiraConfiguredRef.current !== true) return fail("A integração com o Jira não está configurada — não dá pra trocar o responsável daqui.");
    if (roadmapModeRef.current !== "server") return fail("O Roadmap precisa estar no servidor pra mexer no Jira.");
    const r = await jiraApi.updateEpic({ key, assignee: displayName ? { displayName } : null });
    if (!r.ok) return fail(r.message);
    applyServerDoc(r);
    return { ok: true };
  }, [ownsCard, byKeyWithCustom, customEpics, positions, prioOrder, filaProdutoOrder, filaUxOrder, persistRoadmap, applyServerDoc]);
  // Move o épico de status no Jira (transição do workflow). Quem vê é todo mundo: o servidor
  // guarda o status novo como override até a leitura do Jira alcançar.
  const moveEpicStatus = useCallback(async (key, status) => {
    const cur = byKeyWithCustom[key];
    if (!cur || !ownsCard(cur)) { setRoadmapError("Esse card não é seu."); return { ok: false }; }
    if (normProject(cur.status) === normProject(status)) return { ok: true };
    const fail = (message) => { setRoadmapError(message); return { ok: false, message }; };
    if (key.startsWith("NOVO-")) return fail("Rascunho ainda não existe no Jira: crie o épico antes de mudar o status.");
    if (jiraConfiguredRef.current !== true) return fail("A integração com o Jira não está configurada — não dá pra mudar o status daqui.");
    if (roadmapModeRef.current !== "server") return fail("O Roadmap precisa estar no servidor pra mexer no Jira.");
    const r = await jiraApi.updateEpic({ key, status });
    if (!r.ok) return fail(r.message);
    applyServerDoc(r);
    return { ok: true };
  }, [ownsCard, byKeyWithCustom, applyServerDoc]);
  // Cria um épico no Jira de uma vez, sem passar pelo drawer: grava o rascunho no servidor (o servidor só
  // cria a partir de um rascunho seu) e já o promove. Se o Jira recusar, o rascunho é desfeito.
  const createEpicNow = useCallback(async ({ summary, project, description, tipo, header }) => {
    const fail = (message) => { setRoadmapError(message); return { ok: false, message }; };
    if (!canCreateCard) return fail("Sem permissão para criar épicos.");
    if (jiraConfiguredRef.current !== true) return fail("A integração com o Jira não está configurada — não dá pra criar o épico daqui.");
    if (roadmapModeRef.current !== "server") return fail("O Roadmap precisa estar no servidor pra criar no Jira.");
    const cur = latestRef.current;
    const key = `NOVO-${Date.now().toString().slice(-6)}`;
    const position = { roadmapLane: null, startWeek: null, durationWeeks: 2 };
    const draft = { key, project, summary, assignee: null, reporter: null, status: "Rascunho", tipo: tipo || null, created: null, priority: null, epic: true, createdBy: user ? user.email : null };
    await persistRoadmap({ ...cur.positions, [key]: position }, [...cur.customEpics, draft], cur.prioOrder, cur.filaProdutoOrder, cur.filaUxOrder);
    if (!serverRef.current.state || !serverRef.current.state.customEpics.some((e) => e.key === key)) return fail("Não consegui guardar o rascunho do épico no servidor.");
    const r = await jiraApi.createEpic({ key, summary, product: project, description, tipo: tipo || null, position, header });
    if (!r.ok) {
      await persistRoadmap(cur.positions, cur.customEpics, cur.prioOrder, cur.filaProdutoOrder, cur.filaUxOrder); // desfaz o rascunho
      return fail(r.message);
    }
    applyServerDoc(r);
    if (r.warning) setRoadmapError(r.warning);
    return { ok: true, key: r.key };
  }, [canCreateCard, user, persistRoadmap, applyServerDoc]);
  const notifyRoadmapError = useCallback((message) => setRoadmapError(message), []);

  // Janela fixa de semanas pra popular o seletor "Semana inicial" do drawer
  // fora do Roadmap (Projetos não tem Gantt, então não tem zoom pra derivar isso).
  const ROADMAP_PAST_WEEKS = 4;
  const roadmapWeeks = useMemo(() => {
    const weekCount = 13;
    const start = addDays(startOfWeek(NOW_DATE), -ROADMAP_PAST_WEEKS * 7);
    return Array.from({ length: weekCount + ROADMAP_PAST_WEEKS }, (_, i) => ({ index: i - ROADMAP_PAST_WEEKS, start: addDays(start, i * 7) }));
  }, []);

  const syncFromJira = useCallback(async () => {
    // O botão já é só do super; o gate aqui é o que vale — a função vive no
    // contexto e qualquer tela nova poderia chamá-la.
    if (!canWriteShared) return { ok: false, reason: "forbidden" };
    setSyncStatus("loading");
    setSyncError(null);
    try {
      const res = await fetch("/api/jira/assignees?list=issues", { credentials: "same-origin" });
      const rows = await res.json();
      if (!res.ok) throw new Error(rows?.message || `HTTP ${res.status}`);
      const only = jiraProjectsRef.current;
      const transformed = rows.map((r) => transformIssueRow(r, only)).filter(Boolean);
      const nextEpics = withResumoFallback(transformed.filter((r) => r.epic));
      const nextTasks = transformed.filter((r) => !r.epic);
      // A planilha sempre teve dezenas de épicos; se a resposta vier com linhas
      // mas nenhuma reconhecida como épico, é sinal de dado incompleto ou de
      // desalinhamento de colunas — melhor falhar alto do que esvaziar o
      // Roadmap silenciosamente (posições agendadas ficam órfãs sem épico pra
      // exibir, mesmo continuando salvas no navegador).
      // Projeto filtrado (ex.: só Custom) pode não ter épico nenhum: lá a checagem não vale.
      if (!only && rows.length > 0 && nextEpics.length === 0) {
        throw new Error("O Jira voltou sem nenhum épico — mantendo os dados anteriores.");
      }
      const syncedAt = new Date().toISOString();
      setEpics(nextEpics);
      setTasks(nextTasks);
      setLastSync(syncedAt);
      setSyncStatus("idle");
      try { await storage.set(DATA_OVERRIDE_KEY, JSON.stringify({ epics: nextEpics, tasks: nextTasks, syncedAt }), true); } catch (e) {}
      const mode = roadmapModeRef.current;
      if (mode === "server" || mode === "needs-migration") {
        const pub = await roadmapStore.putSnapshot({ epics: nextEpics, tasks: nextTasks, syncedAt });
        if (pub.ok) serverRef.current = { ...serverRef.current, snapshotAt: syncedAt };
        else setRoadmapError(`Atualizou aqui, mas não conseguiu compartilhar com os outros usuários: ${pub.message}`);
      }
      return { ok: true };
    } catch (e) {
      setSyncStatus("error");
      setSyncError(e.message);
      return { ok: false, reason: e.message };
    }
  }, [canWriteShared]);

  const clearRoadmapError = useCallback(() => setRoadmapError(null), []);

  // Projetos do Jira do workspace valem na hora, também para o que já estava
  // carregado (o Atualizar só traz dados novos). Rascunho sem produto fica.
  const onlyKey = currentWs && currentWs.jiraProjects ? currentWs.jiraProjects.join("|") : "";
  const { epicsShown, tasksShown, customShown, allProjects } = useMemo(() => {
    const only = onlyKey ? new Set(onlyKey.split("|").map(normProject)) : null;
    const keep = (r) => !only || !r.project || only.has(normProject(r.project));
    const all = [...new Set([...epicsView, ...(tasks || [])].map((r) => r.project).filter(Boolean))].sort();
    // Issue criada aqui com outro tipo (tarefa, história…) mora em customEpics
    // com epic: false — aparece junto das tarefas até a planilha trazê-la.
    const customVisible = only ? customEpics.filter(keep) : customEpics;
    const taskKeys = new Set(tasksView.map((t) => t.key));
    const customTasks = customVisible.filter((c) => c.epic === false && !taskKeys.has(c.key));
    const baseTasks = only ? tasksView.filter(keep) : tasksView;
    return {
      epicsShown: only ? epicsView.filter(keep) : epicsView,
      tasksShown: customTasks.length ? [...customTasks, ...baseTasks] : baseTasks,
      customShown: customVisible.filter((c) => c.epic !== false),
      allProjects: all,
    };
  }, [epicsView, tasks, tasksView, customEpics, onlyKey]);

  // Automação das filas: o status do Jira põe o card na fila de Produto ou de UX
  // (ou tira das duas, em Dev). Só o superusuário grava, uma vez por mudança, e o
  // que alguém moveu à mão não é desfeito (regra em planQueueAutomation). O Gantt
  // fica de fora: tem a colocação automática dele, acima.
  const queueAutoSigRef = useRef("");
  useEffect(() => {
    if (!roadmapLoaded || roadmapMode !== "server" || !canWriteShared || pendingRef.current > 0) return;
    const cur = latestRef.current;
    const plan = planQueueAutomation({ cards: [...epicsShown, ...tasksShown], positions: cur.positions, filaProdutoOrder: cur.filaProdutoOrder, filaUxOrder: cur.filaUxOrder });
    if (!plan) return;
    const sig = plan.changes.map((c) => `${c.key}:${c.to}`).join("|");
    if (sig === queueAutoSigRef.current) return; // já tentei exatamente isto: não repete em laço se o salvamento falhar
    queueAutoSigRef.current = sig;
    setPositions(plan.positions);
    setFilaProdutoOrder(plan.filaProdutoOrder);
    setFilaUxOrder(plan.filaUxOrder);
    persistRoadmap(plan.positions, cur.customEpics, cur.prioOrder, plan.filaProdutoOrder, plan.filaUxOrder);
  }, [epicsShown, tasksShown, positions, filaProdutoOrder, filaUxOrder, roadmapLoaded, roadmapMode, canWriteShared, persistRoadmap]);

  const value = useMemo(() => ({
    epics: epicsShown, tasks: tasksShown, allProjects, setEpics, setTasks, syncFromJira, lastSync, syncStatus, syncError,
    jiraConfigured,
    // customEpics = lista completa (é ela que se salva: o servidor trata o que
    // falta como apagado); customEpicsShown = filtrada, só para exibir.
    positions, setPositions, customEpics, customEpicsShown: customShown, setCustomEpics, prioOrder, setPrioOrder,
    filaProdutoOrder, setFilaProdutoOrder, filaUxOrder, setFilaUxOrder,
    roadmapSaving, persistRoadmap, updatePosition, addEpic, deleteEpic, saveDrawer, roadmapWeeks,
    roadmapMode, roadmapError, clearRoadmapError, localSummary, migrateToServer, reassignEpic, moveEpicStatus, createEpicNow, notifyRoadmapError,
  }), [
    epicsShown, tasksShown, allProjects, syncFromJira, lastSync, syncStatus, syncError,
    jiraConfigured,
    positions, customEpics, customShown, prioOrder, filaProdutoOrder, filaUxOrder,
    roadmapSaving, persistRoadmap, updatePosition, addEpic, deleteEpic, saveDrawer, roadmapWeeks,
    roadmapMode, roadmapError, clearRoadmapError, localSummary, migrateToServer, reassignEpic, moveEpicStatus, createEpicNow, notifyRoadmapError,
  ]);
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

/* =====================================================================
   INICIATIVAS — camada Produto → Iniciativa → Épico, guardada só neste app
   (não vem da planilha) via /api/initiatives (Vercel KV/Redis).
   ===================================================================== */

const InitiativesCtx = createContext(null);
function useInitiatives() { return useContext(InitiativesCtx); }

function InitiativesProvider({ children }) {
  const { canCreateCard } = useAuth();
  const [initiatives, setInitiatives] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | idle | error
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/initiatives", { credentials: "same-origin" });
      const data = await res.json().catch(() => []);
      if (!res.ok) throw new Error((data && data.message) || `HTTP ${res.status}`);
      setInitiatives(Array.isArray(data) ? data : []);
      setStatus("idle");
      setError(null);
    } catch (e) {
      setStatus("error");
      setError(e.message);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  // `extra`: campos do OKR (status, descrição, KR); o Roadmap só manda nome e produto.
  const createInitiative = useCallback(async (name, product, extra = {}) => {
    if (!canCreateCard) return { ok: false };
    try {
      const res = await fetch("/api/initiatives", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...extra, name, product }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, message: data.message };
      setInitiatives((prev) => [...prev, data]);
      return { ok: true, initiative: data };
    } catch (e) {
      return { ok: false, message: e.message };
    }
  }, [canCreateCard]);

  const updateInitiative = useCallback(async (id, patch) => {
    if (!canCreateCard) return { ok: false };
    try {
      const res = await fetch("/api/initiatives", {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, message: data.message };
      setInitiatives((prev) => prev.map((i) => (i.id === id ? data : i)));
      return { ok: true, initiative: data };
    } catch (e) {
      return { ok: false, message: e.message };
    }
  }, [canCreateCard]);

  const deleteInitiative = useCallback(async (id) => {
    if (!canCreateCard) return { ok: false };
    try {
      const res = await fetch(`/api/initiatives?id=${encodeURIComponent(id)}`, { method: "DELETE", credentials: "same-origin" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { ok: false, message: data.message };
      }
      setInitiatives((prev) => prev.filter((i) => i.id !== id));
      return { ok: true };
    } catch (e) {
      return { ok: false, message: e.message };
    }
  }, [canCreateCard]);

  const initiativeByEpicKey = useMemo(() => {
    const map = {};
    initiatives.forEach((init) => { (init.epicKeys || []).forEach((k) => { map[k] = init; }); });
    return map;
  }, [initiatives]);

  // Um épico pertence no máximo a uma iniciativa: tira da anterior (se houver)
  // antes de gravar na nova. `initiativeId` nulo só remove.
  const assignEpicToInitiative = useCallback(async (epicKey, initiativeId) => {
    if (!canCreateCard) return { ok: false };
    const current = initiativeByEpicKey[epicKey];
    if ((current ? current.id : null) === initiativeId) return { ok: true };
    if (current) {
      const r = await updateInitiative(current.id, { epicKeys: current.epicKeys.filter((k) => k !== epicKey) });
      if (!r.ok) return r;
    }
    if (!initiativeId) return { ok: true };
    const target = initiatives.find((i) => i.id === initiativeId);
    if (!target) return { ok: false, message: "Iniciativa não encontrada" };
    return updateInitiative(initiativeId, { epicKeys: [...target.epicKeys, epicKey] });
  }, [canCreateCard, initiativeByEpicKey, initiatives, updateInitiative]);

  const value = useMemo(() => ({
    initiatives, status, error, reload, createInitiative, updateInitiative, deleteInitiative,
    initiativeByEpicKey, assignEpicToInitiative,
  }), [initiatives, status, error, reload, createInitiative, updateInitiative, deleteInitiative, initiativeByEpicKey, assignEpicToInitiative]);

  return <InitiativesCtx.Provider value={value}>{children}</InitiativesCtx.Provider>;
}

function layerOf(t) { return t.tipo || "Sem classificação"; }
function epicLabel(epics, parentKey) {
  if (!parentKey) return null;
  const epic = epics.find((e) => e.key === parentKey);
  return epic ? epic.summary : parentKey;
}
function initials(name) {
  if (!name) return "—";
  const p = name.trim().split(/\s+/);
  return (p[0]?.[0] || "") + (p[1]?.[0] || "");
}
// Primeiro nome + inicial do segundo — pro rótulo do eixo de categoria não
// quebrar linha em nomes longos (ex.: "Caroline Araújo da Silva" → "Caroline A.").
function shortName(name) {
  if (!name) return name;
  const p = name.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[1][0]}.` : p[0];
}
function parseBRDate(str) {
  if (!str) return null;
  const datePart = str.trim().split(" ")[0];
  const [d, m, y] = datePart.split("/");
  if (!d || !m || !y) return null;
  return new Date(`${y}-${m}-${d}T00:00:00`);
}
function daysBetween(a, b) { if (!a || !b) return null; return Math.round((b - a) / 86400000); }
function monthKey(d) { return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` : null; }

function Badge({ children, bg, color }) {
  return (
    <span style={{ background: bg, color, borderRadius: 8, padding: "2px 7px", fontSize: 11, fontWeight: 500, fontFamily: "'Inter Tight', sans-serif" }} className="inline-flex items-center gap-1 whitespace-nowrap">
      {children}
    </span>
  );
}

const fmtCommentDate = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const commentAuthor = (email) => (email ? email.split("@")[0].replace(/[._-]+/g, " ") : "—");

/** Registro de decisões do card, no drawer lateral. */
function CardComments({ cardKey }) {
  const { T } = useTheme();
  const { forCard, add, remove, canWrite, canDelete } = useCardComments();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const list = forCard(cardKey);
  const submit = async () => {
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    setError(null);
    const r = await add(cardKey, value);
    setBusy(false);
    if (r.ok) setText(""); else setError(r.message || "Não foi possível registrar");
  };
  const del = async (c) => {
    if (!window.confirm("Apagar este comentário?")) return;
    const r = await remove("comments", c.id);
    if (!r.ok) setError(r.message || "Não foi possível apagar");
  };
  return (
    <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${T.border2}`, fontFamily: "'Inter Tight', sans-serif" }}>
      <p style={{ fontSize: 12, fontWeight: 600, color: T.ink0, margin: 0 }}>Decisões e comentários {list.length > 0 && <span style={{ color: T.ink2, fontWeight: 500 }}>· {list.length}</span>}</p>
      {list.length === 0 && <p style={{ marginTop: 8, fontSize: 12, color: T.ink2 }}>Nenhum registro ainda.</p>}
      <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
        {list.map((c) => (
          <div key={c.id} style={{ background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 8, padding: "8px 10px" }}>
            <div className="flex items-center justify-between" style={{ gap: 8 }}>
              <span style={{ fontSize: 11, color: T.ink2, textTransform: "capitalize" }}>{commentAuthor(c.createdBy)} · {fmtCommentDate(c.createdAt)}</span>
              {canDelete(c) && (
                <button title="Apagar comentário" aria-label="Apagar comentário" onClick={() => del(c)} style={{ display: "flex", background: "none", border: "none", color: T.ink2, cursor: "pointer", padding: 1 }}><Trash2 size={12} /></button>
              )}
            </div>
            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: T.ink0, lineHeight: 1.45, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{c.name}</p>
          </div>
        ))}
      </div>
      {canWrite ? (
        <div style={{ marginTop: 10 }}>
          <textarea
            value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} disabled={busy}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); } }}
            placeholder="Registre uma decisão: o que ficou definido e por quê…"
            style={{ width: "100%", boxSizing: "border-box", resize: "vertical", background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 8, padding: "8px 10px", fontSize: 12.5, color: T.ink0, fontFamily: "'Inter Tight', sans-serif" }}
          />
          {error && <p role="alert" style={{ marginTop: 6, fontSize: 12, color: "#e08585" }}>{error}</p>}
          <div className="flex items-center justify-between" style={{ marginTop: 6, gap: 8 }}>
            <span style={{ fontSize: 11, color: T.ink2 }}>Cmd/Ctrl + Enter registra</span>
            <button
              disabled={busy || !text.trim()} onClick={submit}
              style={{ borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, border: "none", background: "#5166e6", color: "#fff", cursor: busy || !text.trim() ? "default" : "pointer", opacity: busy || !text.trim() ? 0.6 : 1, fontFamily: "'Inter Tight', sans-serif" }}
            >
              {busy ? "Registrando…" : "Registrar"}
            </button>
          </div>
        </div>
      ) : (
        <p className="inline-flex items-center" style={{ marginTop: 10, gap: 6, fontSize: 11.5, color: T.ink2 }}><Lock size={11} /> Somente leitura: seu perfil não registra comentários.</p>
      )}
    </div>
  );
}

/**
 * `canEdit` só importa na seção de agendamento, que é a única que escreve — e
 * que só o Roadmap monta (`schedulable`). Em Projetos o drawer já é leitura para
 * todo mundo, então o aviso de "card de outro" não aparece lá.
 */
function EpicDrawer({ epic, onClose, weeks, onSave, onDelete, canEdit, jiraConfigured }) {
  const { T, PRODUCT_STYLE } = useTheme();
  const { canCreateCard } = useAuth();
  // "Iniciativa" aqui é a Feature do épico (as camadas do Roadmap).
  const { initiatives, initiativeByEpicKey, assignEpicToInitiative } = useRoadmapFeatures();
  const planIdx = usePlanIndex();
  const { items: planItems } = usePlanning();
  const krLink = useEpicKrLink();
  const epicOkr = epic ? okrOf(epic, planIdx) : null;
  // Tarefa sem vínculo próprio que herda o KR do épico pai.
  const inheritedOkr = epic && !krLink.krOfKey[epic.key] ? epicOkr : null;
  const initiativeLabel = (i) => i.name;
  const schedulable = !!(weeks && onSave);
  const [summary, setSummary] = useState(epic?.summary || "");
  const [lane, setLane] = useState(epic?.roadmapLane || PRIORIZACAO_KEY);
  const [startWeek, setStartWeek] = useState(epic?.startWeek ?? 0);
  const [duration, setDuration] = useState(epic?.durationWeeks ?? 2);
  const [project, setProject] = useState(epic?.project || "");
  const [description, setDescription] = useState(epic?.resumo || "");
  const [tipo, setTipo] = useState(epic?.tipo || "");
  const [assigneeName, setAssigneeName] = useState(epic?.assignee || "");
  const [people, setPeople] = useState([]);
  // Tipo de issue do rascunho ("" = Épico) e épico pai (só para o que não é épico).
  const [issueTypeId, setIssueTypeId] = useState("");
  const [parentKey, setParentKey] = useState("");
  const [issueTypes, setIssueTypes] = useState([]);
  const { epics: sheetEpics } = useData();
  const products = useProducts();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { setSummary(epic?.summary || ""); setLane(epic?.roadmapLane || PRIORIZACAO_KEY); setStartWeek(epic?.startWeek ?? 0); setDuration(epic?.durationWeeks ?? 2); setProject(epic?.project || ""); setDescription(epic?.resumo || ""); setTipo(epic?.tipo || ""); setAssigneeName(epic?.assignee || ""); setIssueTypeId(""); setParentKey(""); setError(null); }, [epic]);
  const epicKey = epic?.key || null;
  const isDraftKey = !!epicKey && epicKey.startsWith("NOVO-");
  const draftProjectForPeople = isDraftKey ? (project || (lane !== PRIORIZACAO_KEY ? lane : "")) : "";
  // Pessoas atribuíveis do projeto, direto do Jira (só quando o card é editável por mim).
  useEffect(() => {
    setPeople([]);
    if (!epicKey || !schedulable || !jiraConfigured || !canEdit) return undefined;
    const q = isDraftKey ? (draftProjectForPeople ? { product: draftProjectForPeople } : null) : { key: epicKey };
    if (!q) return undefined;
    let alive = true;
    jiraApi.assignees(q).then((r) => { if (alive && r?.ok) setPeople(r.users || []); });
    return () => { alive = false; };
  }, [epicKey, isDraftKey, draftProjectForPeople, schedulable, jiraConfigured, canEdit]);
  // Tipos de issue do projeto do rascunho, direto do Jira.
  useEffect(() => {
    setIssueTypes([]);
    if (!isDraftKey || !draftProjectForPeople || !jiraConfigured || !canEdit) return undefined;
    let alive = true;
    jiraApi.issueTypes(draftProjectForPeople).then((r) => { if (alive && r.ok) setIssueTypes(r.types); });
    return () => { alive = false; };
  }, [isDraftKey, draftProjectForPeople, jiraConfigured, canEdit]);
  if (!epic) return null;
  const prod = PRODUCT_STYLE[epic.project] || PRODUCT_STYLE["Backoffice"];
  const isCustom = schedulable && epic.key.startsWith("NOVO-");
  // Épico que já existe no Jira: com a integração ligada dá pra renomear e cancelar daqui.
  const isJira = schedulable && !isCustom;
  const nameEditable = isCustom || (isJira && jiraConfigured && canEdit);
  const canCancelInJira = isJira && jiraConfigured && canEdit;

  const run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      const r = await action();
      if (r && r.ok === false && !r.aborted) setError(r.message || "Não foi possível concluir.");
    } finally {
      setBusy(false);
    }
  };
  const handleSave = () => {
    if (isCustom && project && lane !== PRIORIZACAO_KEY && lane !== project) {
      setError('A camada precisa ser a mesma do projeto (ou "Para priorização").');
      return Promise.resolve();
    }
    return run(() => onSave(epic.key, {
      summary, roadmapLane: lane === PRIORIZACAO_KEY ? null : lane, startWeek: lane === PRIORIZACAO_KEY ? null : startWeek, durationWeeks: duration,
      ...(isCustom ? { project: project || null, description, tipo: tipo || null, issueTypeId: issueTypeId || null, parentKey: chosenType && !chosenType.epic ? parentKey || null : null } : {}),
      ...(assigneeName !== (epic.assignee || "") ? { assignee: assigneeName ? (people.find((u) => u.displayName === assigneeName) || { displayName: assigneeName }) : null } : {}),
    }));
  };
  // Projeto efetivo do rascunho: o escolhido, ou a camada de produto.
  const draftProject = project || (lane !== PRIORIZACAO_KEY ? lane : "");
  const chosenType = issueTypes.find((t) => t.id === issueTypeId) || null;
  const typeLabel = chosenType && !chosenType.epic ? chosenType.name : "épico";
  const parentOptions = sheetEpics.filter((e) => e.project === draftProject && !e.key.startsWith("NOVO-"));
  const handleDelete = () => run(() => onDelete(epic.key));
  // Responsável: editável em rascunho e em épico do Jira (com integração ligada); senão só leitura.
  const assigneeEditable = schedulable && canEdit && (isCustom || (isJira && jiraConfigured));
  const assigneeOptions = [...new Set([...(assigneeName ? [assigneeName] : []), ...(epic.assignee ? [epic.assignee] : []), ...people.map((u) => u.displayName)])]
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  const assigneeBlocked = busy || (isCustom && jiraConfigured && !draftProject);
  const assigneeField = (assigneeEditable || epic.assignee) && (
    <>
      <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Responsável</p>
      {assigneeEditable ? (
        <select
          value={assigneeName} onChange={(e) => setAssigneeName(e.target.value)} disabled={assigneeBlocked}
          style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
        >
          <option value="">Sem responsável</option>
          {assigneeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      ) : (
        <p style={{ fontSize: 13, color: T.ink0, fontFamily: "'Inter Tight', sans-serif" }}>{epic.assignee}</p>
      )}
    </>
  );
  const hint = !jiraConfigured || !canEdit ? null
    : isCustom ? (draftProject ? `Ao salvar, ${chosenType && !chosenType.epic ? `esta issue (${typeLabel})` : "este épico"} será criado no Jira (projeto ${draftProject}).` : "Escolha o projeto para criar no Jira. Até lá é só um rascunho daqui.")
    : isJira ? "Mudar o nome aqui também muda no Jira." : null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", justifyContent: "flex-end", background: "rgba(0,0,0,0.45)" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ height: "100%", width: 360, overflowY: "auto", borderLeft: `1px solid ${T.border2}`, background: T.bg0, padding: 20 }}>
        <div className="flex items-center justify-between">
          {epic.key.startsWith("NOVO-") ? (
            <span style={{ fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>{epic.key}</span>
          ) : (
            <a href={jiraUrl(epic.key)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif", textDecoration: "none" }}>
              {epic.key}
            </a>
          )}
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.ink1, cursor: "pointer" }}><X size={16} /></button>
        </div>

        {nameEditable ? (
          <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Nome do épico" disabled={!canEdit || busy}
            style={{ marginTop: 10, width: "100%", background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 8, padding: "8px 10px", fontSize: 15, fontWeight: 600, color: T.ink0, fontFamily: "'Plus Jakarta Sans', sans-serif" }} />
        ) : (
          <h3 style={{ marginTop: 8, fontSize: 17, fontWeight: 700, color: T.ink0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{epic.summary}</h3>
        )}

        {isCustom && (
          <>
            <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Projeto</p>
            <select
              value={project} onChange={(e) => setProject(e.target.value)} disabled={!canEdit || busy}
              style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
            >
              <option value="">Selecione o projeto…</option>
              {[...new Set([...products, ...(project ? [project] : [])])].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>

            {jiraConfigured && draftProject && (
              <>
                <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Tipo de issue</p>
                <select
                  value={issueTypeId} onChange={(e) => { setIssueTypeId(e.target.value); setParentKey(""); }} disabled={!canEdit || busy}
                  style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
                >
                  <option value="">Épico</option>
                  {issueTypes.filter((t) => !t.epic).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                {chosenType && !chosenType.epic && (
                  <>
                    <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Épico pai (opcional)</p>
                    <select
                      value={parentKey} onChange={(e) => setParentKey(e.target.value)} disabled={!canEdit || busy}
                      style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
                    >
                      <option value="">Sem épico pai</option>
                      {parentOptions.map((e) => <option key={e.key} value={e.key}>{e.key} · {e.summary}</option>)}
                    </select>
                  </>
                )}
              </>
            )}

            <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Tipo de entrega</p>
            <select
              value={tipo} onChange={(e) => setTipo(e.target.value)} disabled={!canEdit || busy}
              style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
            >
              <option value="">Selecione…</option>
              {TIPOS_ENTREGA.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>

            {assigneeField}

            <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Descrição</p>
            <textarea
              value={description} onChange={(e) => setDescription(e.target.value)} disabled={!canEdit || busy}
              rows={5} maxLength={10000} placeholder="Descreva o épico: contexto, objetivo, o que entra e o que não entra."
              style={{ width: "100%", resize: "vertical", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, lineHeight: 1.45, padding: "8px 10px", fontFamily: "'Inter Tight', sans-serif" }}
            />

            {draftProject && (
              <>
                <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Feature</p>
                <select
                  value={initiativeByEpicKey[epic.key]?.id || ""}
                  onChange={(e) => assignEpicToInitiative(epic.key, e.target.value || null)}
                  disabled={!canCreateCard}
                  style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
                >
                  <option value="">Nenhuma</option>
                  {initiatives.filter((i) => !i.product || i.product === draftProject || (i.epicKeys || []).includes(epic.key)).map((i) => <option key={i.id} value={i.id}>{initiativeLabel(i)}</option>)}
                </select>
              </>
            )}
          </>
        )}

        {!isCustom && (
          <>
            {epic.resumo && (
              <p style={{ marginTop: 8, fontSize: 13, lineHeight: 1.45, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>{epic.resumo}</p>
            )}
            <div className="flex flex-wrap" style={{ gap: 6, marginTop: 10 }}>
              <Badge bg={prod.subtle} color={prod.text}>{epic.project}</Badge>
              {epic.tipo && <Badge bg={T.bg2} color={T.ink1}>{epic.tipo}</Badge>}
              {epic.priority && <Badge bg={T.bg2} color={T.ink2}>{epic.priority}</Badge>}
            </div>

            {assigneeField}

            <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Feature</p>
            <select
              value={initiativeByEpicKey[epic.key]?.id || ""}
              onChange={(e) => assignEpicToInitiative(epic.key, e.target.value || null)}
              disabled={!canCreateCard}
              style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
            >
              <option value="">Nenhuma</option>
              {initiatives.filter((i) => !i.product || i.product === epic.project || (i.epicKeys || []).includes(epic.key)).map((i) => <option key={i.id} value={i.id}>{initiativeLabel(i)}</option>)}
            </select>

            <p style={{ marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Key Result</p>
            <select
              value={krLink.krOfKey[epic.key]?.id || ""}
              onChange={async (e) => { const r = await krLink.assignToKr(epic.key, e.target.value || null); if (!r.ok) setError(r.message || "Não foi possível vincular ao Key Result"); }}
              disabled={!canCreateCard}
              style={{ width: "100%", borderRadius: 8, border: `1px solid ${epicOkr ? T.border2 : "#d1700088"}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
            >
              <option value="">{inheritedOkr ? "Herdar do épico pai" : "Sem vínculo"}</option>
              {planItems.objectives.map((o) => (
                <optgroup key={o.id} label={o.name}>
                  {planItems.keyResults.filter((k) => k.objectiveId === o.id).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                </optgroup>
              ))}
              {planItems.keyResults.some((k) => !planItems.objectives.some((o) => o.id === k.objectiveId)) && (
                <optgroup label="Sem objetivo">
                  {planItems.keyResults.filter((k) => !planItems.objectives.some((o) => o.id === k.objectiveId)).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                </optgroup>
              )}
            </select>
            {inheritedOkr && <p style={{ marginTop: 4, fontSize: 11.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Herdado do épico {epic.parent}: {inheritedOkr.kr.name}</p>}

            <dl style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8, fontSize: 12.5, fontFamily: "'Inter Tight', sans-serif" }}>
              {[
                ...(epic.type && !isEpicItem(epic) ? [["Tipo", epic.type]] : []),
                ["Responsável", epic.assignee],
                ["Relator", epic.reporter],
                ["Desenvolvedor", epic.developer],
                ["Testador", epic.tester],
                ["Status (Jira)", epic.status],
                ["Criado em", epic.created],
                ["Data de início", epic.dataInicio],
                ["Data de conclusão", epic.dataConcl],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between"><dt style={{ color: T.ink1 }}>{k}</dt><dd style={{ color: T.ink0 }}>{v || "—"}</dd></div>
              ))}
            </dl>
          </>
        )}

        {schedulable && (
          <>
            <p style={{ marginTop: 20, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Camada</p>
            <select value={lane} onChange={(e) => { setLane(e.target.value); if (isCustom && e.target.value !== PRIORIZACAO_KEY && !project) setProject(e.target.value); }} disabled={!canEdit} style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}>
              <option value={PRIORIZACAO_KEY}>Para priorização</option>
              {[...new Set([...products, ...(epic.project ? [epic.project] : [])])].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>

            {lane !== PRIORIZACAO_KEY && (
              <>
                <p style={{ marginTop: 16, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Semana inicial</p>
                <select value={startWeek} onChange={(e) => setStartWeek(Number(e.target.value))} disabled={!canEdit} style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}>
                  {weeks.map((w) => <option key={w.index} value={w.index}>Semana de {fmtWeek(w.start)}</option>)}
                </select>

                <p style={{ marginTop: 16, marginBottom: 6, fontSize: 12, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Duração (semanas)</p>
                <div className="flex items-center" style={{ gap: 8 }}>
                  {canEdit && <button onClick={() => setDuration((d) => Math.max(1, d - 1))} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 26, height: 26, borderRadius: 6, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, cursor: "pointer" }}><Minus size={12} /></button>}
                  <span style={{ fontSize: 13, color: T.ink0, fontFamily: "'Inter Tight', sans-serif", minWidth: 20, textAlign: "center" }}>{duration}</span>
                  {canEdit && <button onClick={() => setDuration((d) => Math.min(12, d + 1))} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 26, height: 26, borderRadius: 6, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, cursor: "pointer" }}><Plus size={12} /></button>}
                </div>
              </>
            )}

            {canEdit ? (
              <>
                {hint && <p style={{ marginTop: 20, fontSize: 11.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif", lineHeight: 1.4 }}>{hint}</p>}
                {error && <p role="alert" style={{ marginTop: 10, fontSize: 12, color: "#e08585", fontFamily: "'Inter Tight', sans-serif", lineHeight: 1.4 }}>{error}</p>}
                <div className="flex items-center justify-between" style={{ marginTop: hint || error ? 12 : 24 }}>
                  {isCustom || canCancelInJira ? (
                    <button disabled={busy} onClick={handleDelete} style={{ fontSize: 12, color: "#e08585", background: "none", border: "none", cursor: busy ? "default" : "pointer", opacity: busy ? 0.6 : 1, fontFamily: "'Inter Tight', sans-serif" }}>
                      {isCustom ? "Excluir" : "Cancelar no Jira"}
                    </button>
                  ) : <span />}
                  <button
                    disabled={busy} onClick={handleSave}
                    style={{ borderRadius: 8, padding: "7px 14px", fontSize: 12.5, fontWeight: 600, border: "none", cursor: busy ? "default" : "pointer", opacity: busy ? 0.7 : 1, background: "#5166e6", color: "#fff", fontFamily: "'Inter Tight', sans-serif" }}
                  >
                    {busy ? "Salvando…" : "Salvar"}
                  </button>
                </div>
              </>
            ) : (
              <p className="inline-flex items-center" style={{ marginTop: 24, gap: 6, fontSize: 11.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>
                <Lock size={11} /> Somente leitura: este card não é seu.
              </p>
            )}
          </>
        )}

        <CardComments cardKey={epic.key} />
      </div>
    </div>
  );
}


/* =====================================================================
   ANÁLISES — Visão Geral (org-wide, os 6 produtos Dev), com as 8 etapas
   ===================================================================== */

function AnaliseKpi({ label, value, tone }) {
  const { T } = useTheme();
  const tones = { neutral: T.ink0, amber: "#d17000", rose: "#fc2d37", emerald: "#00aa6c", sky: "#5166e6" };
  return (
    <div style={{ borderRadius: 12, border: `1px solid ${T.border2}`, background: T.bg1, padding: 14, flex: 1, minWidth: 140, boxShadow: T.cardShadow }}>
      <p style={{ fontSize: 11.5, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>{label}</p>
      <p style={{ marginTop: 6, fontSize: 22, fontWeight: 700, color: tone ? tones[tone] : T.ink0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{value}</p>
    </div>
  );
}

function SectionTitle({ title, sub }) {
  const { T } = useTheme();
  return (
    <div style={{ marginTop: 22, marginBottom: 8 }}>
      <p style={{ fontSize: 14, fontWeight: 600, color: T.ink0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{title}</p>
      {sub && <p style={{ fontSize: 12, color: T.ink1, marginTop: 2, fontFamily: "'Inter Tight', sans-serif" }}>{sub}</p>}
    </div>
  );
}

const ISSUE_TYPES = ["Story", "Task", "Bug", "Incidentes", "Spike"];

function FilterSelect({ value, onChange, options, T }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0,
        fontSize: 12.5, fontFamily: "'Inter Tight', sans-serif", padding: "6px 8px", minWidth: 150, cursor: "pointer",
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function AllocationDonut({ title, data, T, TIPO_STYLE, rcTooltip }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const RADIAN = Math.PI / 180;
  const renderLabel = (props) => {
    const { cx, cy, midAngle, outerRadius, value } = props;
    if (!value) return null;
    const radius = outerRadius + 14;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    const pct = total ? Math.round((100 * value) / total) : 0;
    return (
      <text x={x} y={y} fill={T.ink1} fontSize={10.5} fontFamily="'Inter Tight', sans-serif" textAnchor={x > cx ? "start" : "end"} dominantBaseline="central">
        {`${value} (${pct}%)`}
      </text>
    );
  };
  return (
    <div style={{ width: 230 }}>
      <p style={{ fontSize: 12.5, fontWeight: 600, color: T.ink0, textAlign: "center", marginBottom: 2, fontFamily: "'Inter Tight', sans-serif" }}>{title}</p>
      <div style={{ height: 210, position: "relative" }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2} label={renderLabel} labelLine={false}>
              {data.map((d, i) => <Cell key={i} fill={TIPO_STYLE[d.name].dot} />)}
            </Pie>
            <Tooltip {...rcTooltip} formatter={(v, n) => [`${v} (${total ? Math.round((100 * v) / total) : 0}%)`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", pointerEvents: "none" }}>
          <span style={{ fontSize: 17, fontWeight: 700, color: T.ink0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{total}</span>
          <span style={{ fontSize: 9.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>issues</span>
        </div>
      </div>
    </div>
  );
}

function AnaliseScreen() {
  const { T, PRODUCT_STYLE, TIPO_STYLE, theme, palette } = useTheme();
  const { tasks: TASKS_SEED } = useData();
  const rcAxis = { fill: T.ink1, fontSize: 11.5, fontFamily: "'Inter Tight', sans-serif" };
  const rcTooltip = { contentStyle: { background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 8, fontSize: 12, fontFamily: "'Inter Tight', sans-serif" }, labelStyle: { color: T.ink0 }, itemStyle: { color: T.ink0 } };
  const countPctLabel = (total) => (props) => {
    const { x, y, width, height, value } = props;
    if (!value) return null;
    const pct = total ? Math.round((100 * value) / total) : 0;
    return (
      <text x={x + width + 6} y={y + height / 2} dy={4} fontSize={11} fill={T.ink1} fontFamily="'Inter Tight', sans-serif">
        {value} ({pct}%)
      </text>
    );
  };
  const sum = (arr, key) => arr.reduce((a, o) => a + (o[key] || 0), 0);

  const [period, setPeriod] = useState("10");
  const [etapa, setEtapa] = useState("all");
  const [issueType, setIssueType] = useState("all");
  const [origem, setOrigem] = useState("all");
  const [tipoEntrega, setTipoEntrega] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [reporter, setReporter] = useState("all");
  const products = useProducts();
  // Guarda os desmarcados: produto novo que chega da planilha já entra marcado.
  const [excludedProducts, setExcludedProducts] = useState(() => new Set());
  const selectedProducts = useMemo(() => new Set(products.filter((p) => !excludedProducts.has(p))), [products, excludedProducts]);

  const assigneeOptions = useMemo(() => (
    [...new Set(TASKS_SEED.filter((t) => t.assignee).map((t) => t.assignee))].sort()
  ), [TASKS_SEED]);
  const reporterOptions = useMemo(() => (
    [...new Set(TASKS_SEED.filter((t) => t.reporter).map((t) => t.reporter))].sort()
  ), [TASKS_SEED]);

  const toggleProduct = (p) => setExcludedProducts((prev) => {
    const n = new Set(prev);
    n.has(p) ? n.delete(p) : n.add(p);
    return products.every((x) => n.has(x)) ? new Set() : n; // nunca deixa vazio
  });
  const resetFilters = () => {
    setPeriod("10"); setEtapa("all"); setIssueType("all"); setOrigem("all"); setTipoEntrega("all");
    setAssignee("all"); setReporter("all");
    setExcludedProducts(new Set());
  };

  const tasks = useMemo(() => {
    return TASKS_SEED.filter((t) => {
      if (!selectedProducts.has(t.project)) return false;
      if (etapa !== "all" && t.stage !== etapa) return false;
      if (issueType !== "all" && t.type !== issueType) return false;
      if (origem === "yes" && !t.intercom) return false;
      if (origem === "no" && t.intercom) return false;
      if (tipoEntrega !== "all" && layerOf(t) !== tipoEntrega) return false;
      if (assignee !== "all" && t.assignee !== assignee) return false;
      if (reporter !== "all" && t.reporter !== reporter) return false;
      if (period !== "all") {
        const d = parseBRDate(t.created);
        if (!d) return false;
        if (period === "month" && monthKey(d) !== monthKey(NOW_DATE)) return false;
        if (period === "10" && daysBetween(d, NOW_DATE) > 10) return false;
        if (period === "30" && daysBetween(d, NOW_DATE) > 30) return false;
        if (period === "90" && daysBetween(d, NOW_DATE) > 90) return false;
      }
      return true;
    });
  }, [period, etapa, issueType, origem, tipoEntrega, assignee, reporter, selectedProducts, TASKS_SEED]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const ativo = tasks.filter((t) => ACTIVE_STAGES.includes(t.stage));
    const done90 = tasks.filter((t) => {
      if (t.stage !== "Concluído") return false;
      const d = parseBRDate(t.dataConcl);
      if (!d) return false;
      return daysBetween(d, NOW_DATE) <= 90;
    }).length;
    const agingArr = ativo.map((t) => daysBetween(parseBRDate(t.created), NOW_DATE)).filter((v) => v !== null);
    const avgAging = agingArr.length ? Math.round(agingArr.reduce((a, b) => a + b, 0) / agingArr.length) : 0;
    const activeAssignees = new Set(ativo.filter((t) => t.assignee).map((t) => t.assignee)).size;

    const dtOrder = ["Inovação", "Melhoria", "Sustentação", "Sem classificação"];
    const allocation = products.map((p) => {
      const row = { project: p };
      dtOrder.forEach((dt) => { row[dt] = tasks.filter((t) => t.project === p && layerOf(t) === dt).length; });
      return row;
    });

    const stageDist = STAGES.map((s) => ({ stage: s, count: tasks.filter((t) => t.stage === s).length }));

    const wipCounts = {};
    ativo.forEach((t) => { if (t.assignee) wipCounts[t.assignee] = (wipCounts[t.assignee] || 0) + 1; });
    const wipEntries = Object.entries(wipCounts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, count]) => ({ name, count }));

    const byProjectAging = {};
    products.forEach((p) => {
      const arr = tasks.filter((t) => t.project === p && ACTIVE_STAGES.includes(t.stage)).map((t) => daysBetween(parseBRDate(t.created), NOW_DATE)).filter((v) => v !== null);
      if (arr.length) byProjectAging[p] = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
    });
    const agingEntries = Object.entries(byProjectAging).sort((a, b) => b[1] - a[1]).map(([project, days]) => ({ project, days }));

    const createdDates = tasks.map((t) => parseBRDate(t.created)).filter(Boolean);
    const doneDates = tasks.filter((t) => t.stage === "Concluído").map((t) => parseBRDate(t.dataConcl)).filter(Boolean);
    const months = [...new Set([...createdDates.map(monthKey), ...doneDates.map(monthKey)])].sort();
    const throughput = months.map((m) => ({
      month: m,
      Criadas: createdDates.filter((d) => monthKey(d) === m).length,
      Concluídas: doneDates.filter((d) => monthKey(d) === m).length,
    }));

    function topByField(field, n = 10) {
      const counts = {};
      tasks.forEach((t) => { const v = t[field]; if (v) counts[v] = (counts[v] || 0) + 1; });
      return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, count }));
    }
    const topReporters = topByField("reporter");
    const topDevelopers = topByField("developer");
    const topTesters = topByField("tester");

    const support = tasks.filter((t) => t.intercom);
    const supportDone = support.filter((t) => t.stage === "Concluído").length;
    const totalDoneAll = tasks.filter((t) => t.stage === "Concluído").length;
    const supportPctDone = totalDoneAll ? Math.round((100 * supportDone) / totalDoneAll) : 0;
    const supportAtivo = support.filter((t) => ACTIVE_STAGES.includes(t.stage)).length;
    const supportBacklog = support.filter((t) => t.stage === "Backlog").length;
    const nonSupportTotal = total - support.length;
    const supportPct = nonSupportTotal ? Math.round((100 * support.length) / nonSupportTotal) : 0;
    const supportByProject = Object.entries(
      support.reduce((acc, t) => { acc[t.project] = (acc[t.project] || 0) + 1; return acc; }, {})
    ).sort((a, b) => b[1] - a[1]).map(([project, count]) => ({ project, count }));

    const topAssignee = wipEntries[0];
    const worstProject = agingEntries[0];

    return { total, ativoCount: ativo.length, done90, avgAging, activeAssignees, allocation, dtOrder, stageDist, wipEntries, agingEntries, throughput, topReporters, topDevelopers, topTesters, support, supportDone, supportPctDone, supportAtivo, supportBacklog, supportPct, supportByProject, topAssignee, worstProject };
  }, [tasks, products]);

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px 40px" }}>
      <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 18, color: T.ink0 }}>Análises — Visão Geral</h1>
      <p style={{ fontSize: 12, color: T.ink1, marginTop: 2 }}>Os 6 produtos Dev juntos · exclui épicos, Cancelado/Arquivado e o projeto Dados</p>

      <div className="flex flex-wrap items-center" style={{ gap: 8, marginTop: 14 }}>
        <FilterSelect T={T} value={period} onChange={setPeriod} options={[
          { value: "all", label: "Todo o período" },
          { value: "month", label: "Mês atual" },
          { value: "10", label: "Últimos 10 dias" },
          { value: "30", label: "Últimos 30 dias" },
          { value: "90", label: "Últimos 90 dias" },
        ]} />
        <FilterSelect T={T} value={etapa} onChange={setEtapa} options={[{ value: "all", label: "Todas as etapas" }, ...STAGES.map((s) => ({ value: s, label: s }))]} />
        <FilterSelect T={T} value={issueType} onChange={setIssueType} options={[{ value: "all", label: "Todos os tipos" }, ...ISSUE_TYPES.map((s) => ({ value: s, label: s }))]} />
        <FilterSelect T={T} value={origem} onChange={setOrigem} options={[
          { value: "all", label: "Todas as origens" },
          { value: "yes", label: "Só veio do Intercom" },
          { value: "no", label: "Excluir Intercom" },
        ]} />
        <FilterSelect T={T} value={tipoEntrega} onChange={setTipoEntrega} options={[{ value: "all", label: "Todos os tipos de entrega" }, ...LAYERS.map((s) => ({ value: s, label: s }))]} />
        <FilterSelect T={T} value={assignee} onChange={setAssignee} options={[{ value: "all", label: "Todos os responsáveis" }, ...assigneeOptions.map((s) => ({ value: s, label: s }))]} />
        <FilterSelect T={T} value={reporter} onChange={setReporter} options={[{ value: "all", label: "Todos os reporters" }, ...reporterOptions.map((s) => ({ value: s, label: s }))]} />
        <button onClick={resetFilters} style={{ fontSize: 12, color: T.ink1, background: "none", border: "none", cursor: "pointer", textDecoration: "underline", fontFamily: "'Inter Tight', sans-serif" }}>Limpar filtros</button>
      </div>

      <div className="flex flex-wrap items-center" style={{ gap: 6, marginTop: 10 }}>
        <span style={{ fontSize: 11.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif", marginRight: 2 }}>Produtos:</span>
        {products.map((p) => {
          const active = selectedProducts.has(p);
          const style = PRODUCT_STYLE[p];
          return (
            <button
              key={p}
              onClick={() => toggleProduct(p)}
              style={{
                borderRadius: 8, padding: "4px 9px", fontSize: 11.5, fontWeight: 500, border: `1px solid ${active ? "transparent" : T.border2}`, cursor: "pointer",
                background: active ? style.subtle : "transparent", color: active ? style.text : T.ink2, fontFamily: "'Inter Tight', sans-serif",
              }}
            >
              {p}
            </button>
          );
        })}
      </div>
      <p style={{ fontSize: 11, color: T.ink2, marginTop: 8 }}>{stats.total} issues no recorte atual</p>

      <div style={{ marginTop: 16, borderRadius: 10, border: `1px solid ${palette.insightBorder}`, background: palette.insightBg, padding: "12px 16px", fontSize: 13, lineHeight: 1.5, color: palette.insightText, fontFamily: "'Inter Tight', sans-serif" }}>
        Hoje o time tem <b style={{ color: T.ink0 }}>{stats.ativoCount} issues em andamento</b> distribuídas entre <b style={{ color: T.ink0 }}>{stats.activeAssignees} pessoas</b>.{" "}
        {stats.topAssignee && <>{" "}<b style={{ color: T.ink0 }}>{stats.topAssignee.name}</b> concentra o maior WIP ({stats.topAssignee.count} issues).{" "}</>}
        {stats.worstProject && <>O maior tempo parado está em <b style={{ color: T.ink0 }}>{stats.worstProject.project}</b>, com aging médio de {stats.worstProject.days} dias.</>}
      </div>

      <div className="flex flex-wrap" style={{ gap: 10, marginTop: 16 }}>
        <AnaliseKpi label="Total ativo (sem épicos)" value={stats.total} />
        <AnaliseKpi label="Em andamento agora" value={stats.ativoCount} tone="sky" />
        <AnaliseKpi label="Concluídas (últ. 90 dias)" value={stats.done90} tone="emerald" />
        <AnaliseKpi label="Aging médio geral" value={`${stats.avgAging} dias`} tone="amber" />
        <AnaliseKpi label="Pessoas com WIP agora" value={stats.activeAssignees} />
      </div>

      <SectionTitle title="Onde a aposta estratégica está concentrada" sub="Quantidade de issues por tipo de entrega, por produto" />
      <div className="flex flex-wrap items-center" style={{ gap: 6, marginBottom: 4 }}>
        {stats.dtOrder.map((dt) => (
          <span key={dt} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, background: TIPO_STYLE[dt].dot, display: "inline-block" }} />
            {dt}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap" style={{ gap: 8 }}>
        <AllocationDonut
          title="Geral — todos os produtos"
          data={stats.dtOrder.map((dt) => ({ name: dt, value: stats.allocation.reduce((a, row) => a + (row[dt] || 0), 0) }))}
          T={T} TIPO_STYLE={TIPO_STYLE} rcTooltip={rcTooltip}
        />
        {stats.allocation.map((row) => (
          <AllocationDonut
            key={row.project}
            title={row.project}
            data={stats.dtOrder.map((dt) => ({ name: dt, value: row[dt] || 0 }))}
            T={T} TIPO_STYLE={TIPO_STYLE} rcTooltip={rcTooltip}
          />
        ))}
      </div>

      <SectionTitle title="Onde o trabalho está, pelas 8 etapas mapeadas" sub="Volume org-wide em cada etapa do fluxo (Backlog → Em design → ... → Concluído)" />
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stats.stageDist} layout="vertical" margin={{ left: 10, right: 50 }}>
            <CartesianGrid stroke={T.border2} horizontal={false} />
            <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} />
            <YAxis type="category" dataKey="stage" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={110} />
            <Tooltip {...rcTooltip} formatter={(v) => [`${v} issues`, ""]} />
            <Bar dataKey="count" radius={[3, 3, 3, 3]} maxBarSize={18}>
              {stats.stageDist.map((entry, i) => (
                <Cell key={i} fill={entry.stage === "Concluído" ? palette.stageDoneColor : palette.stageBarColor} />
              ))}
              <LabelList dataKey="count" content={countPctLabel(sum(stats.stageDist, "count"))} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <SectionTitle title="Quem está sobrecarregado" sub="Issues em andamento agora, por responsável (todos os produtos)" />
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stats.wipEntries} layout="vertical" margin={{ left: 10, right: 50 }}>
            <CartesianGrid stroke={T.border2} horizontal={false} />
            <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey="name" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={110} />
            <Tooltip {...rcTooltip} formatter={(v) => [`${v} issues em andamento`, ""]} />
            <Bar dataKey="count" radius={[3, 3, 3, 3]} maxBarSize={16}>
              {stats.wipEntries.map((_, i) => <Cell key={i} fill={i === 0 ? palette.highlightColor : palette.neutralBarColor} />)}
              <LabelList dataKey="count" content={countPctLabel(sum(stats.wipEntries, "count"))} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <SectionTitle title="Onde o trabalho está empacado" sub="Aging médio (dias) das issues em andamento, por produto" />
      <div style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stats.agingEntries} layout="vertical" margin={{ left: 10 }}>
            <CartesianGrid stroke={T.border2} horizontal={false} />
            <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey="project" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={90} />
            <Tooltip {...rcTooltip} formatter={(v) => [`${v} dias em média`, ""]} />
            <Bar dataKey="days" radius={[3, 3, 3, 3]} maxBarSize={16}>
              {stats.agingEntries.map((_, i) => <Cell key={i} fill={i === 0 ? palette.highlightColor : palette.neutralBarColor} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <SectionTitle title="Ritmo de entrega da organização" sub="Issues criadas vs. concluídas, por mês" />
      <div style={{ height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={stats.throughput} margin={{ left: 4 }}>
            <CartesianGrid stroke={T.border2} vertical={false} />
            <XAxis dataKey="month" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} />
            <YAxis tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
            <Tooltip {...rcTooltip} />
            <Legend wrapperStyle={{ fontSize: 11, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }} />
            <Line type="monotone" dataKey="Criadas" stroke={palette.lineCreated} strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="Concluídas" stroke={palette.lineDone} strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <SectionTitle title="Quem reporta, quem desenvolve, quem testa" sub="Volume de issues por pessoa (campos Reporter, Desenvolvedor e Quem testou do Jira)" />
      {[
        { title: "Principais reporters", data: stats.topReporters, color: palette.reporterColor },
        { title: "Principais desenvolvedores", data: stats.topDevelopers, color: palette.devColor },
        { title: "Principais responsáveis por teste", data: stats.topTesters, color: palette.testerColor },
      ].map(({ title, data, color }) => (
        <div key={title}>
          <p style={{ fontSize: 12.5, color: T.ink1, margin: "10px 0 4px", fontFamily: "'Inter Tight', sans-serif" }}>{title}</p>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ left: 10, right: 50 }}>
                <CartesianGrid stroke={T.border2} horizontal={false} />
                <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={110} />
                <Tooltip {...rcTooltip} formatter={(v) => [`${v} issues`, ""]} />
                <Bar dataKey="count" fill={color} radius={[3, 3, 3, 3]} maxBarSize={14}>
                  <LabelList dataKey="count" content={countPctLabel(sum(data, "count"))} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}

      <div style={{ borderTop: `1px solid ${T.border1}`, margin: "26px 0 0" }} />
      <SectionTitle title="Suporte — veio do Intercom" sub='Issues cujo título traz a tag "[Intercom]", todos os produtos Dev' />
      <div className="flex flex-wrap" style={{ gap: 10 }}>
        <AnaliseKpi label="Total vindo do Intercom" value={`${stats.support.length} (${stats.supportPct}%)`} tone="sky" />
        <AnaliseKpi label="Concluído" value={`${stats.supportDone} (${stats.supportPctDone}%)`} tone="emerald" />
        <AnaliseKpi label="Em andamento" value={stats.supportAtivo} />
        <AnaliseKpi label="Backlog" value={stats.supportBacklog} />
      </div>
      <div style={{ height: 200, marginTop: 14 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stats.supportByProject} layout="vertical" margin={{ left: 10, right: 50 }}>
            <CartesianGrid stroke={T.border2} horizontal={false} />
            <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
            <YAxis type="category" dataKey="project" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={90} />
            <Tooltip {...rcTooltip} formatter={(v) => [`${v} issues`, ""]} />
            <Bar dataKey="count" fill={palette.lineCreated} radius={[3, 3, 3, 3]} maxBarSize={16}>
              <LabelList dataKey="count" content={countPctLabel(sum(stats.supportByProject, "count"))} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}


/* =====================================================================
   ROADMAP (GANTT) — épicos por semana, camadas fixas por produto
   ===================================================================== */

const PRIORIZACAO_KEY = "__PRIORIZACAO__";
const ROADMAP_STORAGE_KEY = "roadmap-v1";

function startOfWeek(d) {
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function fmtWeek(d) {
  const day = d.toLocaleDateString("pt-BR", { day: "2-digit" });
  const month = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  return `${day}/${month}`;
}
function layoutLane(epics) {
  const sorted = [...epics].sort((a, b) => a.startWeek - b.startWeek);
  const rowEnds = [];
  const rowOf = {};
  sorted.forEach((e) => {
    let placed = false;
    for (let r = 0; r < rowEnds.length; r++) {
      if (rowEnds[r] <= e.startWeek) { rowEnds[r] = e.startWeek + e.durationWeeks; rowOf[e.key] = r; placed = true; break; }
    }
    if (!placed) { rowEnds.push(e.startWeek + e.durationWeeks); rowOf[e.key] = rowEnds.length - 1; }
  });
  return { rowOf, rowCount: Math.max(1, rowEnds.length) };
}

/** O Roadmap fornece `okrOf(card)`; fora dele (ou sem OKR carregado) os cards não mostram vínculo. */
const OkrLinkCtx = createContext(null);

/** KR do card, em uma linha: nome do KR (objetivo no tooltip) ou "sem KR" nos épicos que ainda não têm. */
function OkrChip({ epic }) {
  const { T } = useTheme();
  const okr = useContext(OkrLinkCtx);
  if (!okr) return null;
  const link = okr.of(epic);
  if (!link && !isEpicItem(epic)) return null;
  return (
    <div
      title={link ? `${link.objective ? `${link.objective.name} › ` : ""}${link.kr.name}` : "Este épico não está ligado a nenhum Key Result"}
      style={{ marginTop: 3, fontSize: 9.5, lineHeight: 1.3, fontFamily: "'Inter Tight', sans-serif", color: link ? T.ink1 : "#d17000", fontStyle: link ? "normal" : "italic", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
    >
      {link ? `KR · ${link.kr.name}` : "sem KR"}
    </div>
  );
}

function PrioCard({ epic, onDragStart, onOpen, onAdd, onMoveToFilaProduto, onMoveToFilaUx, onDragOverCard, onDropOnCard, onDragEndCard, dropIndicator, canDrag }) {
  const { T, PRODUCT_STYLE, TIPO_STYLE } = useTheme();
  const prod = epic.project ? (PRODUCT_STYLE[epic.project] || PRODUCT_STYLE["Backoffice"]) : null;
  const tipo = TIPO_STYLE[layerOf(epic)];
  return (
    <div
      draggable={canDrag} onDragStart={(e) => onDragStart(e, epic.key)} onClick={() => onOpen(epic)}
      onDragOver={onDragOverCard && ((e) => onDragOverCard(e, epic.key))}
      onDrop={onDropOnCard && ((e) => onDropOnCard(e, epic.key))}
      onDragEnd={onDragEndCard}
      className="pp-card"
      style={{
        background: T.bg1, cursor: canDrag ? "grab" : "pointer", boxShadow: T.cardShadow, minWidth: 150, maxWidth: 220,
        borderRadius: 10, padding: "6px 10px",
        borderTop: `1px solid ${T.border2}`, borderBottom: `1px solid ${T.border2}`,
        borderLeft: dropIndicator === "before" ? `2px solid ${prod ? prod.primary : "#5166e6"}` : `1px solid ${T.border2}`,
        borderRight: dropIndicator === "after" ? `2px solid ${prod ? prod.primary : "#5166e6"}` : `1px solid ${T.border2}`,
      }}
    >
      <div className="flex items-center justify-between" style={{ gap: 6 }}>
        <div className="flex items-center" style={{ gap: 6, minWidth: 0 }}>
          {epic.key.startsWith("NOVO-") ? (
            <span style={{ fontSize: 10.5, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>{epic.key}</span>
          ) : (
            <a href={jiraUrl(epic.key)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} style={{ fontSize: 10.5, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif", textDecoration: "none" }}>
              {epic.key}
            </a>
          )}
        </div>
        {prod && <span style={{ width: 6, height: 6, borderRadius: 999, background: prod.primary, display: "inline-block" }} />}
      </div>
      <OkrChip epic={epic} />
      {(onAdd || onMoveToFilaProduto || onMoveToFilaUx) && (
        <div className="flex items-center" style={{ gap: 10, marginTop: 3, flexWrap: "wrap" }}>
          {onMoveToFilaProduto && (
            <label className="inline-flex items-center" style={{ gap: 3, fontSize: 9, color: T.ink2, fontFamily: "'Inter Tight', sans-serif", cursor: "pointer" }} onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox" checked={false} title="Mover para a fila de Produto"
                onChange={(e) => { e.stopPropagation(); onMoveToFilaProduto(epic.key); }}
                style={{ accentColor: prod ? prod.primary : "#5166e6", cursor: "pointer", flexShrink: 0 }}
              />
              Fila Produto
            </label>
          )}
          {onMoveToFilaUx && (
            <label className="inline-flex items-center" style={{ gap: 3, fontSize: 9, color: T.ink2, fontFamily: "'Inter Tight', sans-serif", cursor: "pointer" }} onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox" checked={false} title="Mover para a fila de UX"
                onChange={(e) => { e.stopPropagation(); onMoveToFilaUx(epic.key); }}
                style={{ accentColor: prod ? prod.primary : "#5166e6", cursor: "pointer", flexShrink: 0 }}
              />
              Fila UX
            </label>
          )}
          {onAdd && (
            <label className="inline-flex items-center" style={{ gap: 3, fontSize: 9, color: T.ink2, fontFamily: "'Inter Tight', sans-serif", cursor: "pointer" }} onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox" checked={false} title="Adicionar ao Gantt"
                onChange={(e) => { e.stopPropagation(); onAdd(epic.key); }}
                style={{ accentColor: prod ? prod.primary : "#5166e6", cursor: "pointer", flexShrink: 0 }}
              />
              Gantt
            </label>
          )}
        </div>
      )}
      <p style={{ marginTop: 2, fontSize: 12, color: T.ink0, fontFamily: "'Inter Tight', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{epic.summary || "(sem título)"}</p>
      {epic.status && (
        <span style={{ display: "inline-block", marginTop: 4, borderRadius: 6, padding: "1px 6px", fontSize: 9.5, fontWeight: 500, background: T.bg2, color: T.ink1, fontFamily: "'Inter Tight', sans-serif", whiteSpace: "nowrap" }}>
          {epic.status}
        </span>
      )}
      {isEpicDone(epic) && epic.dataConcl && (
        <span title="Data de conclusão" style={{ display: "inline-block", marginTop: 4, marginLeft: 4, borderRadius: 6, padding: "1px 6px", fontSize: 9.5, fontWeight: 500, background: `${DONE_COLOR}1f`, color: DONE_COLOR, fontFamily: "'Inter Tight', sans-serif", whiteSpace: "nowrap" }}>
          Done em {String(epic.dataConcl).slice(0, 10)}
        </span>
      )}
      <div className="flex items-center justify-between" style={{ marginTop: 5 }}>
        <span className="inline-flex items-center" style={{ gap: 4, fontSize: 10, color: tipo.text, fontFamily: "'Inter Tight', sans-serif" }}>
          <span style={{ width: 5, height: 5, borderRadius: 999, background: tipo.dot, display: "inline-block" }} />{layerOf(epic)}
        </span>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 17, height: 17, borderRadius: 999, background: T.bg2, color: T.ink0, fontSize: 8.5, fontWeight: 700, textTransform: "uppercase", border: `1px solid ${T.border2}`, fontFamily: "'Inter Tight', sans-serif" }}>
          {initials(epic.assignee)}
        </div>
      </div>
    </div>
  );
}

function EpicBar({ epic, onDragStart, onOpen, onResize, onRemove, canEdit, showAssignee = true }) {
  const { T, PRODUCT_STYLE } = useTheme();
  const prod = PRODUCT_STYLE[epic.roadmapLane] || PRODUCT_STYLE["Backoffice"];
  const okr = useContext(OkrLinkCtx);
  const link = okr ? okr.of(epic) : null;
  const okrLabel = okr ? (link ? `KR: ${link.kr.name}` : "sem KR") : null;
  return (
    <div
      title={[epic.summary, showAssignee ? epic.assignee : epic.roadmapLane, okrLabel].filter(Boolean).join(" · ")}
      draggable={canEdit} onDragStart={(e) => onDragStart(e, epic.key)} onClick={() => onOpen(epic)}
      style={{
        display: "flex", alignItems: "center", gap: 6, height: 26, borderRadius: 7, padding: "0 8px", cursor: canEdit ? "grab" : "pointer",
        background: prod.subtle, border: `1px solid ${prod.primary}55`, overflow: "hidden", margin: "3px 2px",
        width: "100%", boxSizing: "border-box",
      }}
    >
      <span style={{ width: 5, height: 5, borderRadius: 999, background: prod.primary, flexShrink: 0 }} />
      {showAssignee && epic.assignee && (
        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 15, height: 15, borderRadius: 999, background: prod.primary, color: "#fff", fontSize: 7.5, fontWeight: 700, textTransform: "uppercase", flexShrink: 0, fontFamily: "'Inter Tight', sans-serif" }}>
          {initials(epic.assignee)}
        </span>
      )}
      <span style={{ fontSize: 11, fontWeight: 500, color: prod.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Inter Tight', sans-serif", flex: "1 1 auto", minWidth: 0 }}>
        {epic.summary}
      </span>
      {canEdit && (
        <span style={{ marginLeft: "auto", display: "flex", gap: 2, flexShrink: 0 }}>
          <button onClick={(e) => { e.stopPropagation(); onResize(epic.key, -1); }} style={{ display: "flex", background: "none", border: "none", color: prod.text, cursor: "pointer", padding: 1 }}><Minus size={10} /></button>
          <button onClick={(e) => { e.stopPropagation(); onResize(epic.key, 1); }} style={{ display: "flex", background: "none", border: "none", color: prod.text, cursor: "pointer", padding: 1 }}><Plus size={10} /></button>
          <button title="Excluir do Gantt" onClick={(e) => { e.stopPropagation(); onRemove(epic.key); }} style={{ display: "flex", background: "none", border: "none", color: prod.text, cursor: "pointer", padding: 1 }}><X size={11} /></button>
        </span>
      )}
    </div>
  );
}

/* =====================================================================
   DESENVOLVEDORES — visão geral por pessoa + cards que cada um trabalhou
   ===================================================================== */

function DevelopersScreen() {
  const { T, PRODUCT_STYLE, TIPO_STYLE, palette } = useTheme();
  const { tasks: TASKS_SEED } = useData();
  const products = useProducts();
  const rcAxis = { fill: T.ink1, fontSize: 11.5, fontFamily: "'Inter Tight', sans-serif" };
  const rcTooltip = { contentStyle: { background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 8, fontSize: 12, fontFamily: "'Inter Tight', sans-serif" }, labelStyle: { color: T.ink0 }, itemStyle: { color: T.ink0 } };

  const [period, setPeriod] = useState("10");
  const [selectedDev, setSelectedDev] = useState(null);

  const tasks = useMemo(() => {
    return TASKS_SEED.filter((t) => {
      if (t.stage !== "Concluído") return true; // status em andamento: sempre aparece, sem filtro de data
      if (period === "all") return true;
      const d = parseBRDate(t.dataConcl);
      if (!d) return false;
      if (period === "month" && monthKey(d) !== monthKey(NOW_DATE)) return false;
      if (period === "10" && daysBetween(d, NOW_DATE) > 10) return false;
      if (period === "30" && daysBetween(d, NOW_DATE) > 30) return false;
      if (period === "90" && daysBetween(d, NOW_DATE) > 90) return false;
      return true;
    });
  }, [period, TASKS_SEED]);

  const devs = useMemo(() => {
    const map = {};
    tasks.forEach((t) => { if (t.developer) (map[t.developer] || (map[t.developer] = [])).push(t); });
    return Object.entries(map)
      .map(([name, list]) => {
        const ativo = list.filter((t) => ACTIVE_STAGES.includes(t.stage));
        const agingArr = ativo.map((t) => daysBetween(parseBRDate(t.created), NOW_DATE)).filter((v) => v !== null);
        return {
          name,
          count: list.length,
          ativoCount: ativo.length,
          doneCount: list.filter((t) => t.stage === "Concluído").length,
          avgAging: agingArr.length ? Math.round(agingArr.reduce((a, b) => a + b, 0) / agingArr.length) : 0,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [tasks]);

  const totals = useMemo(() => {
    const withDev = tasks.filter((t) => t.developer);
    const ativo = withDev.filter((t) => ACTIVE_STAGES.includes(t.stage));
    const agingArr = ativo.map((t) => daysBetween(parseBRDate(t.created), NOW_DATE)).filter((v) => v !== null);
    return {
      devCount: devs.length,
      total: withDev.length,
      ativoCount: ativo.length,
      doneCount: withDev.filter((t) => t.stage === "Concluído").length,
      avgAging: agingArr.length ? Math.round(agingArr.reduce((a, b) => a + b, 0) / agingArr.length) : 0,
    };
  }, [tasks, devs]);

  useEffect(() => {
    if (selectedDev && !devs.some((d) => d.name === selectedDev)) setSelectedDev(null);
    if (!selectedDev && devs.length) setSelectedDev(devs[0].name);
  }, [devs, selectedDev]);

  const detail = useMemo(() => {
    if (!selectedDev) return null;
    const list = tasks.filter((t) => t.developer === selectedDev).sort((a, b) => {
      const sa = STAGES.indexOf(a.stage), sb = STAGES.indexOf(b.stage);
      if (sa !== sb) return (sa === -1 ? STAGES.length : sa) - (sb === -1 ? STAGES.length : sb);
      const da = parseBRDate(a.created), db = parseBRDate(b.created);
      return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
    });
    const ativo = list.filter((t) => ACTIVE_STAGES.includes(t.stage));
    const agingArr = ativo.map((t) => daysBetween(parseBRDate(t.created), NOW_DATE)).filter((v) => v !== null);
    const avgAging = agingArr.length ? Math.round(agingArr.reduce((a, b) => a + b, 0) / agingArr.length) : 0;
    const done = list.filter((t) => t.stage === "Concluído").length;
    const stageDist = STAGES.map((s) => ({ stage: s, count: list.filter((t) => t.stage === s).length })).filter((r) => r.count > 0);
    const byProduct = products.map((p) => ({ name: p, value: list.filter((t) => t.project === p).length })).filter((r) => r.value > 0);
    const byTipo = LAYERS.map((l) => ({ name: l, value: list.filter((t) => layerOf(t) === l).length })).filter((r) => r.value > 0);
    return { list, ativoCount: ativo.length, avgAging, done, stageDist, byProduct, byTipo };
  }, [selectedDev, tasks, products]);

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px 40px" }}>
      <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 18, color: T.ink0 }}>Desenvolvedores</h1>
      <p style={{ fontSize: 12, color: T.ink1, marginTop: 2 }}>Visão geral por pessoa e os cards que cada um trabalhou (campo Desenvolvedor do Jira)</p>

      <div className="flex flex-wrap items-center" style={{ gap: 8, marginTop: 14 }}>
        <FilterSelect T={T} value={period} onChange={setPeriod} options={[
          { value: "all", label: "Concluídos: todo o período" },
          { value: "month", label: "Concluídos no mês atual" },
          { value: "10", label: "Concluídos nos últ. 10 dias" },
          { value: "30", label: "Concluídos nos últ. 30 dias" },
          { value: "90", label: "Concluídos nos últ. 90 dias" },
        ]} />
        <span style={{ fontSize: 11, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Filtra só quem está Concluído — os demais status sempre aparecem</span>
      </div>

      <SectionTitle title="Visão geral — todos os desenvolvedores" sub="Totalizadores do recorte atual, sem precisar selecionar ninguém" />
      <div className="flex flex-wrap" style={{ gap: 10 }}>
        <AnaliseKpi label="Desenvolvedores ativos" value={totals.devCount} />
        <AnaliseKpi label="Total de cards" value={totals.total} />
        <AnaliseKpi label="Em andamento agora" value={totals.ativoCount} tone="sky" />
        <AnaliseKpi label="Concluídos no recorte" value={totals.doneCount} tone="emerald" />
        <AnaliseKpi label="Aging médio geral" value={`${totals.avgAging} dias`} tone="amber" />
      </div>

      <div style={{ marginTop: 14, borderRadius: 12, border: `1px solid ${T.border2}`, overflow: "hidden" }}>
        <div className="flex items-center" style={{ padding: "8px 12px", background: T.bg2, fontSize: 11, fontWeight: 600, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>
          <span style={{ flex: 1 }}>Desenvolvedor</span>
          <span style={{ width: 80, textAlign: "right" }}>Total</span>
          <span style={{ width: 100, textAlign: "right" }}>Em andamento</span>
          <span style={{ width: 100, textAlign: "right" }}>Concluídos</span>
          <span style={{ width: 110, textAlign: "right" }}>Aging médio</span>
        </div>
        {devs.length === 0 && (
          <p style={{ padding: 14, fontSize: 12, color: T.ink2, fontFamily: "'Inter Tight', sans-serif", background: T.bg1 }}>Nenhum card com desenvolvedor no recorte atual.</p>
        )}
        {devs.map((d, i) => (
          <button
            key={d.name}
            onClick={() => setSelectedDev(d.name)}
            className="flex items-center"
            style={{ width: "100%", padding: "8px 12px", background: d.name === selectedDev ? palette.insightBg : T.bg1, borderTop: i === 0 ? "none" : `1px solid ${T.border2}`, borderLeft: "none", borderRight: "none", borderBottom: "none", cursor: "pointer", textAlign: "left", fontFamily: "'Inter Tight', sans-serif" }}
          >
            <span className="flex items-center" style={{ flex: 1, gap: 8, minWidth: 0 }}>
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, borderRadius: 999, background: T.bg2, color: T.ink0, fontSize: 9, fontWeight: 700, textTransform: "uppercase", flexShrink: 0 }}>
                {initials(d.name)}
              </span>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: T.ink0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
            </span>
            <span style={{ width: 80, textAlign: "right", fontSize: 12.5, color: T.ink0 }}>{d.count}</span>
            <span style={{ width: 100, textAlign: "right", fontSize: 12.5, color: T.ink0 }}>{d.ativoCount}</span>
            <span style={{ width: 100, textAlign: "right", fontSize: 12.5, color: T.ink0 }}>{d.doneCount}</span>
            <span style={{ width: 110, textAlign: "right", fontSize: 12.5, color: T.ink0 }}>{d.avgAging} dias</span>
          </button>
        ))}
      </div>

      <SectionTitle title="Detalhe por desenvolvedor" sub="Selecione um nome (na tabela acima ou na lista) para ver os cards" />
      <div className="flex" style={{ gap: 20, alignItems: "flex-start" }}>
        <div style={{ width: 220, flexShrink: 0, borderRadius: 12, border: `1px solid ${T.border2}`, background: T.bg1, overflow: "hidden" }}>
          {devs.length === 0 && (
            <p style={{ padding: 14, fontSize: 12, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Nenhum card com desenvolvedor no recorte atual.</p>
          )}
          {devs.map((d) => {
            const active = d.name === selectedDev;
            return (
              <button
                key={d.name}
                onClick={() => setSelectedDev(d.name)}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: 8, padding: "9px 12px",
                  border: "none", borderBottom: `1px solid ${T.border2}`, cursor: "pointer", textAlign: "left",
                  background: active ? palette.insightBg : "transparent",
                }}
              >
                <span className="flex items-center" style={{ gap: 8, minWidth: 0 }}>
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, borderRadius: 999, background: T.bg2, color: T.ink0, fontSize: 9, fontWeight: 700, textTransform: "uppercase", flexShrink: 0, fontFamily: "'Inter Tight', sans-serif" }}>
                    {initials(d.name)}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: active ? 600 : 500, color: T.ink0, fontFamily: "'Inter Tight', sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span>
                </span>
                <span style={{ fontSize: 11, color: T.ink2, fontFamily: "'Inter Tight', sans-serif", flexShrink: 0 }}>{d.count}</span>
              </button>
            );
          })}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {!detail && <p style={{ fontSize: 12.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Selecione um desenvolvedor na lista ao lado.</p>}
          {detail && (
            <>
              <div className="flex flex-wrap" style={{ gap: 10 }}>
                <AnaliseKpi label="Total no recorte" value={detail.list.length} />
                <AnaliseKpi label="Em andamento agora" value={detail.ativoCount} tone="sky" />
                <AnaliseKpi label="Concluídos no recorte" value={detail.done} tone="emerald" />
                <AnaliseKpi label="Aging médio (ativos)" value={`${detail.avgAging} dias`} tone="amber" />
              </div>

              <SectionTitle title="Volume por etapa" />
              <div style={{ height: Math.max(120, detail.stageDist.length * 34) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={detail.stageDist} layout="vertical" margin={{ left: 10, right: 50 }}>
                    <CartesianGrid stroke={T.border2} horizontal={false} />
                    <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
                    <YAxis type="category" dataKey="stage" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={110} />
                    <Tooltip {...rcTooltip} formatter={(v) => [`${v} issues`, ""]} />
                    <Bar dataKey="count" radius={[3, 3, 3, 3]} maxBarSize={18}>
                      {detail.stageDist.map((entry, i) => (
                        <Cell key={i} fill={entry.stage === "Concluído" ? palette.stageDoneColor : palette.stageBarColor} />
                      ))}
                      <LabelList dataKey="count" content={(props) => {
                        const { x, y, width, height, value } = props;
                        if (!value) return null;
                        const total = detail.list.length;
                        const pct = total ? Math.round((100 * value) / total) : 0;
                        return (
                          <text x={x + width + 6} y={y + height / 2} dy={4} fontSize={11} fill={T.ink1} fontFamily="'Inter Tight', sans-serif">
                            {value} ({pct}%)
                          </text>
                        );
                      }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-wrap" style={{ gap: 20, marginTop: 4 }}>
                {detail.byProduct.length > 0 && (
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <SectionTitle title="Por produto" />
                    <div style={{ height: 180 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={detail.byProduct} layout="vertical" margin={{ left: 10, right: 50 }}>
                          <CartesianGrid stroke={T.border2} horizontal={false} />
                          <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
                          <YAxis type="category" dataKey="name" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={90} />
                          <Tooltip {...rcTooltip} formatter={(v) => [`${v} issues`, ""]} />
                          <Bar dataKey="value" radius={[3, 3, 3, 3]} maxBarSize={16}>
                            {detail.byProduct.map((entry, i) => (
                              <Cell key={i} fill={(PRODUCT_STYLE[entry.name] || PRODUCT_STYLE["Backoffice"]).primary} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
                {detail.byTipo.length > 0 && (
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <SectionTitle title="Por tipo de entrega" />
                    <div style={{ height: 180 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={detail.byTipo} layout="vertical" margin={{ left: 10, right: 50 }}>
                          <CartesianGrid stroke={T.border2} horizontal={false} />
                          <XAxis type="number" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} allowDecimals={false} />
                          <YAxis type="category" dataKey="name" tick={rcAxis} axisLine={{ stroke: T.border2 }} tickLine={false} width={110} />
                          <Tooltip {...rcTooltip} formatter={(v) => [`${v} issues`, ""]} />
                          <Bar dataKey="value" radius={[3, 3, 3, 3]} maxBarSize={16}>
                            {detail.byTipo.map((entry, i) => (
                              <Cell key={i} fill={(TIPO_STYLE[entry.name] || TIPO_STYLE["Sem classificação"]).dot} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>

              <SectionTitle title="Cards" sub={`${detail.list.length} issues no recorte atual`} />
              <div style={{ borderRadius: 12, border: `1px solid ${T.border2}`, overflow: "hidden" }}>
                {detail.list.map((t, i) => {
                  const prod = PRODUCT_STYLE[t.project] || PRODUCT_STYLE["Backoffice"];
                  return (
                    <div key={t.key} className="flex items-center justify-between" style={{ gap: 10, padding: "9px 12px", background: T.bg1, borderTop: i === 0 ? "none" : `1px solid ${T.border2}` }}>
                      <div className="flex items-center" style={{ gap: 8, minWidth: 0 }}>
                        <a href={jiraUrl(t.key)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, fontWeight: 500, color: T.ink1, fontFamily: "'Inter Tight', sans-serif", textDecoration: "none", flexShrink: 0 }}>{t.key}</a>
                        <span style={{ fontSize: 12.5, color: T.ink0, fontFamily: "'Inter Tight', sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.summary}</span>
                      </div>
                      <div className="flex items-center" style={{ gap: 6, flexShrink: 0 }}>
                        <Badge bg={prod.subtle} color={prod.text}>{t.project}</Badge>
                        {t.type && <Badge bg={T.bg2} color={T.ink2}>{t.type}</Badge>}
                        <Badge bg={T.bg2} color={T.ink1}>{t.stage || t.status}</Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function RoadmapScreen() {
  const { T, PRODUCT_STYLE } = useTheme();
  const products = useProducts();
  // Sombra o NOW_DATE fixo do módulo por um valor vivo, senão a linha de "hoje"
  // (e as próprias semanas do Gantt) travam no dia em que a aba foi aberta.
  const NOW_DATE = useNow();
  const {
    epics: EPICS_SEED, tasks: TASKS,
    positions, setPositions, customEpics, customEpicsShown, setCustomEpics, prioOrder, setPrioOrder,
    filaProdutoOrder, setFilaProdutoOrder, filaUxOrder, setFilaUxOrder,
    roadmapSaving: saving, persistRoadmap: persist, updatePosition, addEpic: addEpicShared, deleteEpic: deleteEpicShared, saveDrawer: saveDrawerShared,
    roadmapMode, roadmapError, clearRoadmapError, localSummary, migrateToServer, jiraConfigured, reassignEpic, notifyRoadmapError,
  } = useData();
  // Único lugar onde o admin escreve: cria card e mexe NOS DELE (posição no
  // Gantt, fila, nome, duração, exclusão). Épico da planilha não tem dono, então
  // só o super o move. Reordenar as listas mexe na ordem de todo mundo: super.
  const { user, canCreateCard, ownsCard, canWriteShared } = useAuth();
  const { initiatives, createInitiative, deleteInitiative, assignEpicToInitiative, updateInitiative, initiativeByEpicKey } = useRoadmapFeatures();
  const krLink = useEpicKrLink();
  const { moveComments } = useCardComments();
  // Vínculo com os OKRs: o KR guarda os épicos (`epicKeys`); aqui só se lê.
  const planIdx = usePlanIndex();
  const { items: planItems } = usePlanning();
  const [okrFilter, setOkrFilter] = useState("all");
  const okrCtx = useMemo(() => ({ of: (card) => okrOf(card, planIdx) }), [planIdx]);
  const [weekCount, setWeekCount] = useState(13);
  // "produto" (linhas = produtos, com iniciativas) ou "responsavel" (linhas = pessoas; as barras mantêm a cor do produto).
  const [viewMode, setViewModeState] = useState(() => {
    try { const v = localStorage.getItem("roadmap-view"); return v === "responsavel" || v === "okr" ? v : "produto"; } catch { return "produto"; }
  });
  const setViewMode = (v) => { setViewModeState(v); try { localStorage.setItem("roadmap-view", v); } catch { /* sem storage: vale só nesta sessão */ } };
  const byAssignee = viewMode === "responsavel";
  const byOkr = viewMode === "okr";
  const [openKey, setOpenKey] = useState(null);
  // Qualquer card (épico, tarefa, story, bug) abre o mesmo drawer.
  const openItem = (e) => setOpenKey(e.key);
  const [migrating, setMigrating] = useState(false);
  const [migrationMsg, setMigrationMsg] = useState(null);
  const importInputRef = useRef(null);
  const runMigration = async (stateOverride) => {
    setMigrating(true);
    setMigrationMsg(null);
    const r = await migrateToServer(stateOverride);
    setMigrating(false);
    if (!r.ok) setMigrationMsg(r.message);
  };
  const onImportFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const st = parsed && parsed.positions !== undefined ? parsed : null;
      if (!st) throw new Error("formato");
      await runMigration({
        positions: st.positions || {},
        customEpics: st.customEpics || [],
        prioOrder: st.prioOrder || [],
        filaProdutoOrder: st.filaProdutoOrder || st.filaOrder || [],
        filaUxOrder: st.filaUxOrder || [],
      });
    } catch (err) {
      setMigrationMsg("Arquivo inválido: use o JSON de backup do Roadmap (com positions, customEpics e as filas).");
    }
  };
  const [showAddInitiative, setShowAddInitiative] = useState(false);
  const [newInitName, setNewInitName] = useState("");
  const [newInitProduct, setNewInitProduct] = useState("");
  const [newInitError, setNewInitError] = useState(null);
  const [dragKey, setDragKey] = useState(null);
  const [dragOverInitId, setDragOverInitId] = useState(null);
  const [prioDropInfo, setPrioDropInfo] = useState(null);
  const [filaProdutoDropInfo, setFilaProdutoDropInfo] = useState(null);
  const [filaUxDropInfo, setFilaUxDropInfo] = useState(null);
  // Parte de baixo do Roadmap: três camadas independentes — Produtos (fila de
  // Produto), UX (fila de UX) e Projetos (priorização por projeto) —, cada uma
  // com o próprio filtro. Projetos também alterna Épicos/Tarefas e Na fila/Done.
  const [layerFilters, setLayerFilters] = useState({
    produtos: { product: "all", search: "" },
    ux: { product: "all", search: "" },
    projetos: { product: "all", search: "", kind: "epics", state: "open", limit: 40, sort: "desc" },
  });
  const setLayerFilter = (layer, patch) => setLayerFilters((prev) => ({ ...prev, [layer]: { ...prev[layer], ...patch } }));
  // Recolher/expandir: quais produtos e iniciativas estão com os épicos
  // escondidos no Gantt. Não persiste entre sessões de propósito — é um
  // estado de visualização, não um dado do board.
  const [collapsedProducts, setCollapsedProducts] = useState(() => new Set());
  const [collapsedInitiatives, setCollapsedInitiatives] = useState(() => new Set());
  const toggleProductCollapsed = useCallback((p) => {
    setCollapsedProducts((prev) => { const next = new Set(prev); next.has(p) ? next.delete(p) : next.add(p); return next; });
  }, []);
  const toggleInitiativeCollapsed = useCallback((id) => {
    setCollapsedInitiatives((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  }, []);

  const addEpic = () => { const key = addEpicShared(); if (key) setOpenKey(key); };
  // Excluir: rascunho some daqui; épico do Jira é CANCELADO lá (com confirmação).
  // A iniciativa do épico acompanha: a chave some (ou, ao criar no Jira, troca).
  const deleteEpic = async (key) => {
    const isJira = !key.startsWith("NOVO-");
    if (isJira && !window.confirm(`Cancelar ${key} no Jira?\n\nO épico vai para o status Cancelado e sai do Roadmap. As histórias dele não são alteradas, e dá para reabri-lo no Jira depois.`)) {
      return { ok: false, aborted: true };
    }
    const init = initiativeByEpicKey[key];
    const r = await deleteEpicShared(key);
    if (!r.ok) return r;
    if (init) await updateInitiative(init.id, { epicKeys: init.epicKeys.filter((k) => k !== key) });
    await krLink.unlinkEpic(key);
    setOpenKey(null);
    return r;
  };
  const saveDrawer = async (key, patch) => {
    const init = initiativeByEpicKey[key];
    const r = await saveDrawerShared(key, patch);
    if (!r.ok) return r;
    if (r.newKey) await moveComments(key, r.newKey);
    if (r.newKey && init) await updateInitiative(init.id, { epicKeys: init.epicKeys.map((k) => (k === key ? r.newKey : k)) });
    if (r.newKey) await krLink.rekeyEpic(key, r.newKey);
    setOpenKey(null);
    return r;
  };

  // Tarefa, story ou bug entra no Roadmap quando alguém a agenda no Gantt ou a
  // põe numa fila (Produto/UX); fora disso fica só na camada Projetos.
  const allEpics = useMemo(() => {
    const queued = new Set([...filaProdutoOrder, ...filaUxOrder]);
    const placedTasks = (TASKS || []).filter((t) => (positions[t.key] && positions[t.key].roadmapLane) || queued.has(t.key));
    return [...mergeCustomEpics(EPICS_SEED, customEpicsShown), ...placedTasks];
  }, [EPICS_SEED, customEpicsShown, TASKS, positions, filaProdutoOrder, filaUxOrder]);
  const byKey = useMemo(() => Object.fromEntries([...(TASKS || []), ...allEpics].map((e) => [e.key, e])), [allEpics, TASKS]);

  const PAST_WEEKS = 4; // ~1 mês antes de hoje, sempre visível pra trás
  const WEEK_COL_PX = 200; // largura mínima de cada coluna de semana — mais larga pra caber ~6 semanas por tela em vez de 8
  // Marcos fixos (linha vermelha pontilhada) que não acompanham o dia atual.
  const GANTT_MARKERS = useMemo(() => [new Date(2026, 9, 26), new Date(2026, 8, 1)], []);

  const weeks = useMemo(() => {
    const start = addDays(startOfWeek(NOW_DATE), -PAST_WEEKS * 7);
    return Array.from({ length: weekCount + PAST_WEEKS }, (_, i) => ({ index: i - PAST_WEEKS, start: addDays(start, i * 7) }));
  }, [weekCount, NOW_DATE]);
  const currentWeekIndex = 0;
  const colOf = (index) => index + PAST_WEEKS + 1;
  const INIT_COL_PX = 170;
  const PROD_COL_PX = 160;

  const scrollRef = useRef(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = PAST_WEEKS * WEEK_COL_PX;
  }, []);

  const enrichedAll = useMemo(() => allEpics.map((e) => ({ ...e, ...(positions[e.key] || { roadmapLane: null, startWeek: null, durationWeeks: 2 }) })), [allEpics, positions]);
  // O filtro de KR vale para o Gantt e para as camadas de baixo de uma vez: tudo parte daqui.
  const enriched = useMemo(() => (okrFilter === "all" ? enrichedAll : enrichedAll.filter((e) => matchesOkrFilter(okrOf(e, planIdx), okrFilter))), [enrichedAll, okrFilter, planIdx]);
  // Quantos dos épicos em aberto já têm KR — o número que mostra o que falta ligar.
  const okrGap = useMemo(() => okrCoverage(enrichedAll.filter((e) => isEpicItem(e) && !isEpicDone(e)), planIdx), [enrichedAll, planIdx]);
  const backlogItems = enriched.filter((e) => !e.roadmapLane && e.status !== "Done");
  const filaProdutoSet = useMemo(() => new Set(filaProdutoOrder), [filaProdutoOrder]);
  const filaUxSet = useMemo(() => new Set(filaUxOrder), [filaUxOrder]);
  const filaSet = useMemo(() => new Set([...filaProdutoOrder, ...filaUxOrder]), [filaProdutoOrder, filaUxOrder]);
  const filaProdutoItems = useMemo(() => {
    const byKeyFila = Object.fromEntries(backlogItems.filter((e) => filaProdutoSet.has(e.key)).map((e) => [e.key, e]));
    return filaProdutoOrder.map((k) => byKeyFila[k]).filter(Boolean);
  }, [backlogItems, filaProdutoOrder, filaProdutoSet]);
  const filaUxItems = useMemo(() => {
    const byKeyFila = Object.fromEntries(backlogItems.filter((e) => filaUxSet.has(e.key)).map((e) => [e.key, e]));
    return filaUxOrder.map((k) => byKeyFila[k]).filter(Boolean);
  }, [backlogItems, filaUxOrder, filaUxSet]);
  const prioItemsRaw = backlogItems.filter((e) => !filaSet.has(e.key));
  const prioItems = useMemo(() => {
    const byKeyPrio = Object.fromEntries(prioItemsRaw.map((e) => [e.key, e]));
    const known = prioOrder.filter((k) => byKeyPrio[k]);
    const unknown = prioItemsRaw.filter((e) => !prioOrder.includes(e.key)).map((e) => e.key);
    return [...known, ...unknown].map((k) => byKeyPrio[k]);
  }, [prioItemsRaw, prioOrder]);

  // Cada iniciativa vira uma "layer" própria dentro da camada do produto: uma
  // barra tracejada de cabeçalho, com só os épicos daquela iniciativa embaixo.
  // Épicos sem iniciativa continuam soltos na lane, como antes. Produto e
  // iniciativa podem ser recolhidos — recolhido, a "layer" ocupa só a própria
  // linha de cabeçalho, escondendo o que tem dentro (sem apagar o dado).
  const productLaneMeta = useMemo(() => {
    let rowCursor = 2;
    return products.map((p) => {
      const scheduled = enriched.filter((e) => e.roadmapLane === p && e.startWeek !== null);
      // Iniciativa sem produto (ou que cruza produtos) aparece em toda raia onde
      // tem épico agendado; com produto, aparece na dela mesmo vazia.
      const laneKeys = new Set(scheduled.map((e) => e.key));
      const prodInitiatives = initiatives.filter((i) => i.product === p || (i.epicKeys || []).some((k) => laneKeys.has(k)));
      const startRowForLabel = rowCursor;
      const productCollapsed = collapsedProducts.has(p);

      let groups = [];
      let unassigned = [];
      let unassignedStartRow = rowCursor;
      let unassignedRowOf = {};

      if (!productCollapsed) {
        const assignedKeys = new Set();
        groups = prodInitiatives.map((init) => {
          const items = scheduled.filter((e) => (init.epicKeys || []).includes(e.key));
          items.forEach((e) => assignedKeys.add(e.key));
          const initCollapsed = collapsedInitiatives.has(init.id);
          const headerRow = rowCursor;
          rowCursor += 1;
          const bodyStartRow = rowCursor;
          const { rowOf, rowCount } = !initCollapsed && items.length ? layoutLane(items) : { rowOf: {}, rowCount: 0 };
          rowCursor += rowCount;
          return { initiative: init, headerRow, items: initCollapsed ? [] : items, itemCount: items.length, collapsed: initCollapsed, rowOf, bodyStartRow, bodyRowCount: rowCount };
        });
        unassigned = scheduled.filter((e) => !assignedKeys.has(e.key));
        unassignedStartRow = rowCursor;
        const r = unassigned.length ? layoutLane(unassigned) : { rowOf: {}, rowCount: 0 };
        unassignedRowOf = r.rowOf;
        rowCursor += r.rowCount;
      }

      const rowCount = Math.max(1, rowCursor - startRowForLabel);
      rowCursor = startRowForLabel + rowCount;
      return { product: p, scheduled, groups, unassigned, unassignedStartRow, unassignedRowOf, startRow: startRowForLabel, rowCount, collapsed: productCollapsed };
    });
  }, [enriched, initiatives, collapsedProducts, collapsedInitiatives, products]);
  // Visão por responsável: uma linha por pessoa (ordem alfabética) + "Sem responsável",
  // que existe sempre pra servir de destino ao "tirar o responsável" arrastando.
  const assigneeLaneMeta = useMemo(() => {
    const scheduled = enriched.filter((e) => e.roadmapLane && e.startWeek !== null);
    const names = [...new Set(scheduled.map((e) => e.assignee).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    let rowCursor = 2;
    return [...names, NO_ASSIGNEE].map((name) => {
      const items = scheduled.filter((e) => (e.assignee || NO_ASSIGNEE) === name);
      const { rowOf, rowCount } = items.length ? layoutLane(items) : { rowOf: {}, rowCount: 0 };
      const startRow = rowCursor;
      const count = Math.max(1, rowCount);
      rowCursor += count;
      return { product: name, isAssignee: true, scheduled: items, groups: [], unassigned: items, unassignedStartRow: startRow, unassignedRowOf: rowOf, startRow, rowCount: count, collapsed: false };
    });
  }, [enriched]);
  // Visão por OKR: uma linha por Key Result (na ordem dos objetivos) + "Sem vínculo",
  // que sempre existe para o que ainda não tem KR ficar à vista.
  const okrLaneMeta = useMemo(() => {
    const scheduled = enriched.filter((e) => e.roadmapLane && e.startWeek !== null);
    let rowCursor = 2;
    return buildOkrLanes(scheduled, { objectives: planItems.objectives, keyResults: planItems.keyResults, krByEpic: planIdx.krByEpic, objectiveById: planIdx.objectiveById }).map((lane) => {
      const { rowOf, rowCount } = lane.items.length ? layoutLane(lane.items) : { rowOf: {}, rowCount: 0 };
      const startRow = rowCursor;
      const count = Math.max(1, rowCount);
      rowCursor += count;
      return { product: lane.key, isAssignee: true, label: lane.label, caption: lane.caption, muted: lane.key === NO_LINK, scheduled: lane.items, groups: [], unassigned: lane.items, unassignedStartRow: startRow, unassignedRowOf: rowOf, startRow, rowCount: count, collapsed: false };
    });
  }, [enriched, planItems, planIdx]);
  const laneMeta = byOkr ? okrLaneMeta : byAssignee ? assigneeLaneMeta : productLaneMeta;
  const singleCol = byAssignee || byOkr; // sem a coluna de features: só o rótulo da linha
  const assigneeStyle = { primary: T.ink2, subtle: T.bg2, text: T.ink1 };
  const totalRows = laneMeta.reduce((s, l) => s + l.rowCount, 2);

  const onDragStart = (e, key) => { setDragKey(key); e.dataTransfer.effectAllowed = "move"; };
  const onDropPrio = (e) => {
    e.preventDefault();
    if (dragKey && ownsCard(byKey[dragKey])) {
      const nextPositions = { ...positions, [dragKey]: { ...(positions[dragKey] || {}), roadmapLane: null, startWeek: null } };
      const nextFilaProduto = filaProdutoOrder.filter((k) => k !== dragKey);
      const nextFilaUx = filaUxOrder.filter((k) => k !== dragKey);
      setPositions(nextPositions);
      setFilaProdutoOrder(nextFilaProduto);
      setFilaUxOrder(nextFilaUx);
      persist(nextPositions, customEpics, prioOrder, nextFilaProduto, nextFilaUx);
    }
    setDragKey(null);
  };
  // Um épico só fica em uma fila por vez: entrar na de Produto tira da de UX e vice-versa.
  const moveToFilaProduto = (key) => {
    if (!ownsCard(byKey[key])) return;
    if (filaProdutoOrder.includes(key)) return;
    const nextFilaProduto = [...filaProdutoOrder, key];
    const nextFilaUx = filaUxOrder.filter((k) => k !== key);
    setFilaProdutoOrder(nextFilaProduto);
    setFilaUxOrder(nextFilaUx);
    persist(positions, customEpics, prioOrder, nextFilaProduto, nextFilaUx);
  };
  const moveToFilaUx = (key) => {
    if (!ownsCard(byKey[key])) return;
    if (filaUxOrder.includes(key)) return;
    const nextFilaUx = [...filaUxOrder, key];
    const nextFilaProduto = filaProdutoOrder.filter((k) => k !== key);
    setFilaUxOrder(nextFilaUx);
    setFilaProdutoOrder(nextFilaProduto);
    persist(positions, customEpics, prioOrder, nextFilaProduto, nextFilaUx);
  };
  const onPrioDragOverCard = (e, overKey) => {
    e.preventDefault(); e.stopPropagation();
    if (!dragKey || overKey === dragKey) { setPrioDropInfo(null); return; }
    const rect = e.currentTarget.getBoundingClientRect();
    setPrioDropInfo({ key: overKey, position: e.clientX - rect.left < rect.width / 2 ? "before" : "after" });
  };
  const onPrioDropOnCard = (e, overKey) => {
    e.preventDefault(); e.stopPropagation();
    const key = dragKey;
    const position = prioDropInfo?.position || "before";
    setDragKey(null); setPrioDropInfo(null);
    if (!key || key === overKey) return;
    // Reordenar reescreve a ordem de todos os cards da lista, não só a do card
    // arrastado — por isso é escrita compartilhada, mesmo vindo do dono do card.
    if (!canWriteShared) return;
    const nextPositions = positions[key]?.roadmapLane
      ? { ...positions, [key]: { ...(positions[key] || {}), roadmapLane: null, startWeek: null } }
      : positions;
    const fullOrder = prioItems.map((e) => e.key).filter((k) => k !== key);
    let insertAt = fullOrder.indexOf(overKey);
    if (insertAt === -1) insertAt = fullOrder.length;
    else if (position === "after") insertAt += 1;
    fullOrder.splice(insertAt, 0, key);
    setPositions(nextPositions);
    setPrioOrder(fullOrder);
    persist(nextPositions, customEpics, fullOrder, filaProdutoOrder, filaUxOrder);
  };

  const onFilaProdutoDragOverCard = (e, overKey) => {
    e.preventDefault(); e.stopPropagation();
    if (!dragKey || overKey === dragKey) { setFilaProdutoDropInfo(null); return; }
    const rect = e.currentTarget.getBoundingClientRect();
    setFilaProdutoDropInfo({ key: overKey, position: e.clientX - rect.left < rect.width / 2 ? "before" : "after" });
  };
  const onFilaProdutoDropOnCard = (e, overKey) => {
    e.preventDefault(); e.stopPropagation();
    const key = dragKey;
    const position = filaProdutoDropInfo?.position || "before";
    setDragKey(null); setFilaProdutoDropInfo(null);
    if (!key || key === overKey) return;
    if (!canWriteShared) return;
    const nextPositions = positions[key]?.roadmapLane
      ? { ...positions, [key]: { ...(positions[key] || {}), roadmapLane: null, startWeek: null } }
      : positions;
    const fullOrder = filaProdutoOrder.filter((k) => k !== key);
    let insertAt = fullOrder.indexOf(overKey);
    if (insertAt === -1) insertAt = fullOrder.length;
    else if (position === "after") insertAt += 1;
    fullOrder.splice(insertAt, 0, key);
    const nextFilaUx = filaUxOrder.filter((k) => k !== key);
    setPositions(nextPositions);
    setFilaProdutoOrder(fullOrder);
    setFilaUxOrder(nextFilaUx);
    const nextPrio = prioOrder.filter((k) => k !== key);
    setPrioOrder(nextPrio);
    persist(nextPositions, customEpics, nextPrio, fullOrder, nextFilaUx);
  };
  const onDropFilaProduto = (e) => {
    e.preventDefault();
    if (dragKey && !filaProdutoOrder.includes(dragKey)) moveToFilaProduto(dragKey);
    setDragKey(null);
  };

  const onFilaUxDragOverCard = (e, overKey) => {
    e.preventDefault(); e.stopPropagation();
    if (!dragKey || overKey === dragKey) { setFilaUxDropInfo(null); return; }
    const rect = e.currentTarget.getBoundingClientRect();
    setFilaUxDropInfo({ key: overKey, position: e.clientX - rect.left < rect.width / 2 ? "before" : "after" });
  };
  const onFilaUxDropOnCard = (e, overKey) => {
    e.preventDefault(); e.stopPropagation();
    const key = dragKey;
    const position = filaUxDropInfo?.position || "before";
    setDragKey(null); setFilaUxDropInfo(null);
    if (!key || key === overKey) return;
    if (!canWriteShared) return;
    const nextPositions = positions[key]?.roadmapLane
      ? { ...positions, [key]: { ...(positions[key] || {}), roadmapLane: null, startWeek: null } }
      : positions;
    const fullOrder = filaUxOrder.filter((k) => k !== key);
    let insertAt = fullOrder.indexOf(overKey);
    if (insertAt === -1) insertAt = fullOrder.length;
    else if (position === "after") insertAt += 1;
    fullOrder.splice(insertAt, 0, key);
    const nextFilaProduto = filaProdutoOrder.filter((k) => k !== key);
    setPositions(nextPositions);
    setFilaUxOrder(fullOrder);
    setFilaProdutoOrder(nextFilaProduto);
    const nextPrio = prioOrder.filter((k) => k !== key);
    setPrioOrder(nextPrio);
    persist(nextPositions, customEpics, nextPrio, nextFilaProduto, fullOrder);
  };
  const onDropFilaUx = (e) => {
    e.preventDefault();
    if (dragKey && !filaUxOrder.includes(dragKey)) moveToFilaUx(dragKey);
    setDragKey(null);
  };
  // Item concluído (épico, story, tarefa, bug) que entra no Gantt vai para a
  // semana em que foi feito: a barra termina na semana da data de conclusão.
  // Antes da janela visível, encosta na primeira semana mostrada.
  const doneStartWeek = (item, duration) => {
    if (!item || !isEpicDone(item)) return null;
    const d = doneWeekOf(item, positions[item.key]);
    if (!d) return null;
    const doneWeek = Math.round((d - startOfWeek(NOW_DATE)) / (7 * 86400000));
    return Math.min(weekCount - duration, Math.max(-PAST_WEEKS, doneWeek - duration + 1));
  };
  const enteringStart = (key, weekIndex, duration) => {
    const scheduled = positions[key] && positions[key].roadmapLane;
    const doneAt = scheduled ? null : doneStartWeek(byKey[key], duration);
    return doneAt === null ? weekIndex : doneAt;
  };

  // Concluído que já estava no Gantt e foi movido (ou redimensionado): a semana
  // em que a barra termina passa a ser a da entrega, também na tela Entregas.
  const movedDonePatch = (key, startWeek, duration) => {
    const scheduled = positions[key] && positions[key].roadmapLane;
    if (!scheduled || !byKey[key] || !isEpicDone(byKey[key])) return {};
    return { doneWeek: mondayISO(addDays(startOfWeek(NOW_DATE), (startWeek + duration - 1) * 7)) };
  };

  // Visão por OKR: soltar o card na linha de outro Key Result troca o vínculo (a pessoa confirma antes);
  // "Sem vínculo" desfaz. Devolve false se a troca foi cancelada ou recusada — aí nada se move.
  const relinkByLane = async (key, laneKey) => {
    const card = byKey[key];
    const link = okrOf(card, planIdx);
    const targetId = laneKey === NO_LINK ? null : String(laneKey).replace(/^kr:/, "");
    if ((link ? link.kr.id : null) === targetId) return true;
    if (!canCreateCard) { notifyRoadmapError("Sem permissão para vincular Key Results."); return false; }
    if (!targetId && !krLink.krOfKey[key]) {
      notifyRoadmapError(`${key} herda o Key Result do épico pai: desvincule o épico para tirá-lo desta linha.`);
      return false;
    }
    const target = targetId ? planItems.keyResults.find((k) => k.id === targetId) : null;
    if (targetId && !target) return false;
    const message = target
      ? `Vincular ${key} ao Key Result "${target.name}"?${link ? `\n\nHoje ele está em "${link.kr.name}".` : ""}`
      : `Desvincular ${key} do Key Result "${link.kr.name}"?`;
    if (!window.confirm(message)) return false;
    const r = await krLink.assignToKr(key, targetId);
    if (!r.ok) { notifyRoadmapError(r.message || "Não foi possível alterar o Key Result."); return false; }
    return true;
  };
  const onDropCell = async (e, laneKey, weekIndex) => {
    e.preventDefault();
    if (!dragKey) return;
    const cur = positions[dragKey] || { durationWeeks: 2 };
    weekIndex = enteringStart(dragKey, weekIndex, cur.durationWeeks || 2);
    const donePatch = movedDonePatch(dragKey, weekIndex, cur.durationWeeks || 2);
    if (!byAssignee && !byOkr) {
      updatePosition(dragKey, { roadmapLane: laneKey, startWeek: weekIndex, durationWeeks: cur.durationWeeks || 2, ...donePatch });
      setDragKey(null);
      return;
    }
    // Visão por responsável: a coluna escolhe a semana, a linha escolhe a pessoa; o produto (cor) não muda.
    const epic = byKey[dragKey];
    const product = cur.roadmapLane || epic?.project;
    if (!product) {
      notifyRoadmapError("Esse épico não tem projeto — defina o projeto antes de agendar nesta visão.");
      setDragKey(null);
      return;
    }
    if (byOkr && !(await relinkByLane(dragKey, laneKey))) {
      setDragKey(null);
      return;
    }
    updatePosition(dragKey, { roadmapLane: product, startWeek: weekIndex, durationWeeks: cur.durationWeeks || 2, ...donePatch });
    const target = laneKey === NO_ASSIGNEE ? null : laneKey;
    if (byAssignee && (epic?.assignee || null) !== target && ownsCard(epic)) reassignEpic(dragKey, target);
    setDragKey(null);
  };
  // Soltar um épico em cima da barra tracejada da iniciativa vincula os dois.
  // Se o épico ainda não estava agendado nessa lane (produto), agenda na
  // semana atual — senão mantém onde já estava, só troca a iniciativa.
  const onDropOnInitiative = (e, product, initiativeId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverInitId(null);
    if (!dragKey) return;
    const cur = positions[dragKey];
    if (!cur || cur.roadmapLane !== product || cur.startWeek === null) {
      updatePosition(dragKey, { roadmapLane: product, startWeek: 0, durationWeeks: (cur && cur.durationWeeks) || 2 });
    }
    assignEpicToInitiative(dragKey, initiativeId);
    setDragKey(null);
  };
  const resizeEpic = (key, delta) => {
    const cur = positions[key] || { durationWeeks: 2 };
    const duration = Math.max(1, Math.min(12, (cur.durationWeeks || 2) + delta));
    updatePosition(key, { durationWeeks: duration, ...(cur.startWeek != null ? movedDonePatch(key, cur.startWeek, duration) : {}) });
  };

  const removeFromGantt = (key) => {
    updatePosition(key, { roadmapLane: null, startWeek: null });
  };

  // Realinha o que já está no Gantt e foi concluído: cada barra vai para a
  // semana da data de conclusão. Só mexe no que a pessoa pode mover.
  const misplacedDone = enriched.filter((e) => e.roadmapLane && e.startWeek !== null && ownsCard(e)
    && (() => { const at = doneStartWeek(e, e.durationWeeks || 2); return at !== null && at !== e.startWeek; })());
  const alignDone = () => {
    if (!misplacedDone.length) return;
    const next = { ...positions };
    misplacedDone.forEach((e) => { next[e.key] = { ...next[e.key], startWeek: doneStartWeek(e, e.durationWeeks || 2) }; });
    setPositions(next);
    persist(next, customEpics, prioOrder, filaProdutoOrder, filaUxOrder);
  };

  const addToGantt = (key) => {
    const epic = byKey[key];
    const cur = positions[key] || { durationWeeks: 2 };
    const duration = cur.durationWeeks || 2;
    updatePosition(key, { roadmapLane: epic?.project || null, startWeek: enteringStart(key, 0, duration), durationWeeks: duration });
  };

  const passes = (f) => {
    const needle = f.search.trim().toLowerCase();
    return (e) => (f.product === "all" || e.project === f.product) && (!needle || `${e.key} ${e.summary || ""}`.toLowerCase().includes(needle));
  };
  const filaProdutoShown = filaProdutoItems.filter(passes(layerFilters.produtos));
  const filaUxShown = filaUxItems.filter(passes(layerFilters.ux));
  const pf = layerFilters.projetos;
  const browsing = !(pf.kind === "epics" && pf.state === "open");
  const projetosList = (() => {
    if (!browsing) return prioItems.filter(passes(pf));
    // Fora do Gantt e das filas: tarefas, ou o que já foi feito — para agendar.
    const pool = pf.kind === "epics" ? mergeCustomEpics(EPICS_SEED, customEpicsShown) : (TASKS || []).filter(ISSUE_KIND_MATCH[pf.kind]);
    return pool
      .filter(passes(pf))
      .filter((e) => (pf.state === "done") === isEpicDone(e))
      .filter((e) => !(positions[e.key] && positions[e.key].roadmapLane) && !filaSet.has(e.key))
      .sort((x, y) => {
        // Sempre por status, do mais avançado ao Backlog; no mesmo status,
        // Done ordena pela data de conclusão e em aberto pela de criação.
        const rank = statusRank(x) - statusRank(y);
        if (rank) return rank;
        const at = (e) => (parseBRDate(pf.state === "done" ? e.dataConcl || e.created : e.created) || 0);
        return pf.sort === "asc" ? at(x) - at(y) : at(y) - at(x);
      });
  })();
  const projetosShown = projetosList.slice(0, browsing ? pf.limit : projetosList.length);
  const projetosGroups = (() => {
    const names = [...products, ...new Set(projetosShown.map((e) => e.project).filter((p) => p && !products.includes(p)))];
    const groups = names.map((p) => ({ product: p, items: projetosShown.filter((e) => e.project === p) })).filter((g) => g.items.length || (!browsing && (pf.product === "all" || pf.product === g.product)));
    const outros = projetosShown.filter((e) => !e.project);
    if (outros.length) groups.push({ product: "Sem produto", items: outros });
    return groups;
  })();

  // Cabeçalho de cada camada: título, contador, explicação e o filtro dela.
  const layerHeader = (layer, title, count, help) => {
    const f = layerFilters[layer];
    const chip = (p) => {
      const on = f.product === p;
      const c = p === "all" ? "#5166e6" : (PRODUCT_STYLE[p] || PRODUCT_STYLE["Backoffice"]).primary;
      return (
        <button key={p} onClick={() => setLayerFilter(layer, { product: p, ...(layer === "projetos" ? { limit: 40 } : {}) })}
          style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 999, padding: "2px 9px", fontSize: 11, fontWeight: 500, cursor: "pointer", fontFamily: "'Inter Tight', sans-serif", border: `1px solid ${on ? c : T.border2}`, background: on ? `${c}1f` : T.bg0, color: on ? T.ink0 : T.ink1 }}>
          {p !== "all" && <span style={{ width: 6, height: 6, borderRadius: 999, background: c }} />}{p === "all" ? "Todos" : p}
        </button>
      );
    };
    const toggle = (field, opts) => (
      <div className="flex" style={{ border: `1px solid ${T.border2}`, borderRadius: 8, overflow: "hidden" }}>
        {opts.map(([k, label]) => (
          <button key={k} onClick={() => setLayerFilter(layer, { [field]: k, limit: 40 })}
            style={{ padding: "3px 10px", fontSize: 11.5, fontWeight: 500, border: "none", cursor: "pointer", fontFamily: "'Inter Tight', sans-serif", background: f[field] === k ? "rgba(81,102,230,0.12)" : T.bg0, color: f[field] === k ? "#5166e6" : T.ink1 }}>
            {label}
          </button>
        ))}
      </div>
    );
    return (
      <>
        <div className="flex items-baseline justify-between" style={{ gap: 12, flexWrap: "wrap" }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: T.ink0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            {title} <span style={{ fontSize: 12, fontWeight: 400, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>({count})</span>
          </p>
          <input value={f.search} onChange={(e) => setLayerFilter(layer, { search: e.target.value, ...(layer === "projetos" ? { limit: 40 } : {}) })} placeholder="Buscar chave ou título"
            style={{ width: 220, borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg0, color: T.ink0, fontSize: 12, padding: "4px 8px", fontFamily: "'Inter Tight', sans-serif" }} />
        </div>
        <p style={{ fontSize: 11.5, color: T.ink2, margin: "2px 0 10px", fontFamily: "'Inter Tight', sans-serif" }}>{help}</p>
        <div className="flex items-center" style={{ gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          {["all", ...products].map(chip)}
          {layer === "projetos" && (
            <>
              <span style={{ width: 1, height: 18, background: T.border2, margin: "0 4px" }} />
              {toggle("kind", [["epics", "Épicos"], ["tasks", "Tarefas"], ["stories", "Story"], ["bugs", "Bugs"]])}
              {toggle("state", [["open", "Em aberto"], ["done", "Done"]])}
              {browsing && toggle("sort", [["desc", "Mais recentes"], ["asc", "Mais antigos"]])}
            </>
          )}
        </div>
      </>
    );
  };

  // Do Gantt ou de fora dele (tarefa ainda não agendada): o item com a posição que tiver.
  // Ainda fora do Gantt e já concluído: a semana sugerida é a da conclusão.
  const openEpic = (() => {
    if (!openKey || !byKey[openKey]) return null;
    const pos = positions[openKey] || { roadmapLane: null, startWeek: null, durationWeeks: 2 };
    const suggested = pos.roadmapLane ? null : doneStartWeek(byKey[openKey], pos.durationWeeks || 2);
    return { ...byKey[openKey], ...pos, ...(suggested !== null ? { startWeek: suggested } : {}) };
  })();

  return (
    <OkrLinkCtx.Provider value={okrCtx}>
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
      <div style={{ borderBottom: `1px solid ${T.border1}`, padding: "16px 24px" }}>
        <div className="flex items-center justify-between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 18, color: T.ink0 }}>Roadmap (Gantt)</h1>
            <p style={{ fontSize: 12, color: T.ink1, marginTop: 2 }}>Épicos por semana · arraste entre camadas (produto) e ao longo do tempo</p>
          </div>
          <div className="flex items-center" style={{ gap: 10, flexWrap: "wrap" }}>
            {saving && <span style={{ fontSize: 11, color: T.ink2 }}>salvando…</span>}
            <div className="flex items-center" style={{ gap: 6 }}>
              <span style={{ fontSize: 12, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Ver por:</span>
              <div role="group" aria-label="Ver por" style={{ display: "flex", borderRadius: 8, border: `1px solid ${T.border2}`, overflow: "hidden" }}>
                {[["produto", "Produto"], ["responsavel", "Responsável"], ["okr", "OKR"]].map(([v, label]) => (
                  <button key={v} onClick={() => setViewMode(v)} aria-pressed={viewMode === v}
                    style={{ padding: "5px 10px", fontSize: 12, fontWeight: 500, border: "none", cursor: "pointer", background: viewMode === v ? "#5166e6" : T.bg1, color: viewMode === v ? "#fff" : T.ink0, fontFamily: "'Inter Tight', sans-serif" }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center" style={{ gap: 6 }}>
              <select aria-label="Filtrar por Key Result" value={okrFilter} onChange={(e) => setOkrFilter(e.target.value)}
                style={{ borderRadius: 8, border: `1px solid ${okrFilter === "all" ? T.border2 : "#5166e6"}`, background: T.bg1, color: T.ink0, fontSize: 12, padding: "5px 8px", fontFamily: "'Inter Tight', sans-serif", maxWidth: 220 }}>
                <option value="all">Todos os KRs</option>
                <option value="none">Sem vínculo com KR ({okrGap.total - okrGap.linked})</option>
                {planItems.objectives.map((o) => {
                  const krs = planItems.keyResults.filter((k) => k.objectiveId === o.id);
                  return (
                    <optgroup key={o.id} label={o.name}>
                      <option value={`obj:${o.id}`}>Todo o objetivo</option>
                      {krs.map((k) => <option key={k.id} value={`kr:${k.id}`}>{k.name}</option>)}
                    </optgroup>
                  );
                })}
              </select>
              <span title="Épicos em aberto que já estão ligados a um Key Result" style={{ fontSize: 11, color: okrGap.linked < okrGap.total ? "#d17000" : T.ink2, fontFamily: "'Inter Tight', sans-serif", whiteSpace: "nowrap" }}>
                {okrGap.linked}/{okrGap.total} com KR
              </span>
            </div>
            {canCreateCard && (
              <button onClick={addEpic} style={{ display: "flex", alignItems: "center", gap: 5, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 500, border: "none", cursor: "pointer", background: "#5166e6", color: "#fff", fontFamily: "'Inter Tight', sans-serif" }}>
                <Plus size={12} /> Novo épico
              </button>
            )}
            {canCreateCard && (
              <button onClick={() => { setNewInitError(null); setShowAddInitiative(true); }} style={{ display: "flex", alignItems: "center", gap: 5, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 500, border: `1px solid ${T.border2}`, cursor: "pointer", background: T.bg1, color: T.ink0, fontFamily: "'Inter Tight', sans-serif" }}>
                <Layers size={12} /> Nova feature
              </button>
            )}
            {misplacedDone.length > 0 && (
              <button onClick={alignDone} title="Move os itens concluídos para a semana da data de conclusão"
                style={{ display: "flex", alignItems: "center", gap: 5, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 500, border: `1px solid ${DONE_COLOR}`, cursor: "pointer", background: `${DONE_COLOR}14`, color: DONE_COLOR, fontFamily: "'Inter Tight', sans-serif" }}>
                <Check size={12} /> Alinhar concluídos ({misplacedDone.length})
              </button>
            )}
            <div className="flex items-center" style={{ gap: 4 }}>
              <button onClick={() => setWeekCount((w) => Math.max(6, w - 4))} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 26, height: 26, borderRadius: 6, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, cursor: "pointer" }}><Minus size={12} /></button>
              <span style={{ fontSize: 12, color: T.ink1, minWidth: 70, textAlign: "center", fontFamily: "'Inter Tight', sans-serif" }}>{weekCount} semanas</span>
              <button onClick={() => setWeekCount((w) => Math.min(26, w + 4))} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 26, height: 26, borderRadius: 6, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, cursor: "pointer" }}><Plus size={12} /></button>
            </div>
          </div>
        </div>
      </div>

      {(roadmapMode === "needs-migration" || roadmapMode === "local" || roadmapError) && (
        <div style={{ borderBottom: `1px solid ${T.border1}`, padding: "10px 24px", display: "flex", flexDirection: "column", gap: 8, fontFamily: "'Inter Tight', sans-serif", fontSize: 12.5 }}>
          {roadmapMode === "needs-migration" && canWriteShared && (
            <div style={{ borderRadius: 10, border: "1px solid #d1700055", background: "#d170000d", padding: "10px 12px", color: T.ink0 }}>
              <p style={{ fontWeight: 600 }}>O Roadmap ainda está salvo só no navegador — por isso cada pessoa vê uma versão diferente.</p>
              <p style={{ marginTop: 3, color: T.ink1 }}>
                {localSummary
                  ? `Este navegador tem ${localSummary.positions} posições e ${localSummary.customEpics} épicos criados à mão. Se for a versão certa, envie para o servidor: a partir daí todos veem e editam a mesma coisa.`
                  : "Este navegador não tem dados do Roadmap. Abra o app no navegador onde estavam seus dados, ou importe um backup .json."}
              </p>
              <div className="flex items-center" style={{ gap: 8, marginTop: 8 }}>
                {localSummary && (
                  <button disabled={migrating} onClick={() => runMigration()} style={{ borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, border: "none", cursor: migrating ? "default" : "pointer", background: "#5166e6", color: "#fff", opacity: migrating ? 0.7 : 1 }}>
                    {migrating ? "Enviando…" : "Enviar os dados deste navegador"}
                  </button>
                )}
                <button disabled={migrating} onClick={() => importInputRef.current && importInputRef.current.click()} style={{ borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 500, border: `1px solid ${T.border2}`, cursor: migrating ? "default" : "pointer", background: T.bg1, color: T.ink0 }}>
                  Importar backup (.json)
                </button>
                <input ref={importInputRef} type="file" accept="application/json,.json" onChange={onImportFile} style={{ display: "none" }} />
              </div>
              {migrationMsg && <p style={{ marginTop: 6, color: "#e08585" }}>{migrationMsg}</p>}
            </div>
          )}
          {roadmapMode === "needs-migration" && !canWriteShared && (
            <p style={{ color: T.ink1 }}>O Roadmap ainda não foi migrado para o servidor — aguarde o superusuário. Por enquanto as mudanças não são compartilhadas.</p>
          )}
          {roadmapMode === "local" && (
            <p style={{ color: "#d17000" }}>Servidor do Roadmap indisponível: as mudanças ficam só neste navegador e ninguém mais as vê.</p>
          )}
          {roadmapError && (
            <p style={{ color: "#e08585" }}>
              {roadmapError}{" "}
              <button onClick={clearRoadmapError} style={{ background: "none", border: "none", color: T.ink1, cursor: "pointer", textDecoration: "underline", fontSize: 12 }}>fechar</button>
            </p>
          )}
        </div>
      )}

      {(byAssignee || byOkr) && (
        <div className="flex items-center flex-wrap" style={{ gap: 12, padding: "10px 24px 0", fontFamily: "'Inter Tight', sans-serif", fontSize: 11.5, color: T.ink1 }}>
          {products.map((p) => (
            <span key={p} className="flex items-center" style={{ gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: PRODUCT_STYLE[p].primary }} />{p}
            </span>
          ))}
          {byOkr && <span style={{ marginLeft: "auto", color: T.ink2 }}>Arraste um card para a linha de outro Key Result para vincular (pede confirmação).</span>}
        </div>
      )}
      <div className="flex" style={{ padding: "16px 24px", borderBottom: `1px solid ${T.border1}` }}>
        {/* Painel fixo (produto + iniciativa) — nunca rola horizontalmente, então
            não depende de position:sticky sobre um grid rolável (fonte dos vazamentos). */}
        <div style={{ flexShrink: 0, display: "grid", gridTemplateColumns: singleCol ? `${PROD_COL_PX + INIT_COL_PX}px` : `${PROD_COL_PX}px ${INIT_COL_PX}px`, gridTemplateRows: `32px repeat(${totalRows - 1}, 32px)`, borderRight: `1px solid ${T.border2}` }}>
          <div style={{ gridColumn: 1, gridRow: 1, borderBottom: `1px solid ${T.border2}` }} />
          {!singleCol && <div style={{ gridColumn: 2, gridRow: 1, borderBottom: `1px solid ${T.border2}`, display: "flex", alignItems: "center", fontSize: 11, fontWeight: 600, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>Feature</div>}

          {laneMeta.map((lane) => {
            const style = lane.isAssignee ? assigneeStyle : PRODUCT_STYLE[lane.product];
            return (
              <React.Fragment key={lane.product}>
                {lane.isAssignee ? (
                  <div style={{ gridColumn: 1, gridRow: `${lane.startRow} / span ${lane.rowCount}`, display: "flex", alignItems: "center", gap: 8, borderTop: `2px solid ${T.border2}`, padding: "0 8px" }}>
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, borderRadius: 999, background: T.bg2, color: T.ink1, fontSize: 9, fontWeight: 700, textTransform: "uppercase", flexShrink: 0, fontFamily: "'Inter Tight', sans-serif" }}>
                      {lane.label ? (lane.muted ? "–" : "KR") : lane.product === NO_ASSIGNEE ? "–" : initials(lane.product)}
                    </span>
                    <span title={lane.label ? `${lane.caption ? `${lane.caption} › ` : ""}${lane.label}` : lane.product === NO_ASSIGNEE ? "Sem responsável" : lane.product} style={{ fontSize: 12, fontWeight: 600, color: lane.muted || lane.product === NO_ASSIGNEE ? T.ink2 : T.ink0, fontFamily: "'Inter Tight', sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {lane.label ? (<>{lane.caption && <span style={{ fontWeight: 500, color: T.ink2 }}>{lane.caption} › </span>}{lane.label}</>) : lane.product === NO_ASSIGNEE ? "Sem responsável" : lane.product}
                    </span>
                  </div>
                ) : (
                <div style={{ gridColumn: 1, gridRow: `${lane.startRow} / span ${lane.rowCount}`, display: "flex", alignItems: "center", gap: 4, borderRight: `1px solid ${T.border2}`, borderTop: `2px solid ${T.border2}`, paddingRight: 8 }}>
                  <button
                    onClick={() => toggleProductCollapsed(lane.product)}
                    title={lane.collapsed ? "Expandir" : "Recolher"}
                    style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, flexShrink: 0, border: "none", background: "transparent", color: T.ink1, cursor: "pointer", padding: 0 }}
                  >
                    {lane.collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                  </button>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: style.primary, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: T.ink0, fontFamily: "'Inter Tight', sans-serif" }}>{lane.product}</span>
                </div>
                )}
                {lane.groups.map((g) => {
                  const initRowSpan = 1 + (g.collapsed ? 0 : g.bodyRowCount);
                  return (
                    <div
                      key={g.initiative.id}
                      onClick={() => toggleInitiativeCollapsed(g.initiative.id)}
                      title={g.initiative.name}
                      style={{ gridColumn: 2, gridRow: `${g.headerRow} / span ${initRowSpan}`, display: "flex", alignItems: "flex-start", gap: 5, padding: "6px 8px", borderBottom: `1px dashed ${style.primary}`, cursor: "pointer" }}
                    >
                      <span style={{ width: 7, height: 7, borderRadius: 2, background: style.primary, flexShrink: 0, marginTop: 3 }} />
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: T.ink0, fontFamily: "'Inter Tight', sans-serif", overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>
                        {g.initiative.name}
                        {g.collapsed && g.itemCount > 0 && <span style={{ fontWeight: 500, opacity: 0.7 }}> ({g.itemCount})</span>}
                      </span>
                    </div>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>

        {/* Painel rolável — só as semanas. */}
        <div ref={scrollRef} className="pp-scroll" style={{ overflowX: "auto", overflowY: "hidden", flex: 1, minWidth: 0 }}>
          <div style={{ position: "relative", display: "grid", gridTemplateColumns: `repeat(${weekCount + PAST_WEEKS}, minmax(${WEEK_COL_PX}px, 1fr))`, gridTemplateRows: `32px repeat(${totalRows - 1}, 32px)`, minWidth: (weekCount + PAST_WEEKS) * WEEK_COL_PX }}>
            {weeks.map((w) => (
              <div key={w.index} style={{ gridColumn: colOf(w.index), gridRow: 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: w.index === currentWeekIndex ? 700 : 500, color: w.index === currentWeekIndex ? "#5166e6" : T.ink1, borderBottom: `1px solid ${T.border2}`, fontFamily: "'Inter Tight', sans-serif" }}>
                {fmtWeek(w.start)}
              </div>
            ))}

            {laneMeta.map((lane) => {
              const style = lane.isAssignee ? assigneeStyle : PRODUCT_STYLE[lane.product];
              return (
                <React.Fragment key={lane.product}>
                  {weeks.map((w) => (
                    <div
                      key={w.index}
                      onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDropCell(e, lane.product, w.index)}
                      style={{ gridColumn: colOf(w.index), gridRow: `${lane.startRow} / span ${lane.rowCount}`, borderRight: `1px solid ${T.border1}`, borderBottom: `1px solid ${T.border1}`, borderTop: `2px solid ${T.border2}` }}
                    />
                  ))}
                  {lane.groups.map((g) => {
                    const isDragOver = dragOverInitId === g.initiative.id;
                    const initRowSpan = 1 + (g.collapsed ? 0 : g.bodyRowCount);
                    return (
                    <React.Fragment key={g.initiative.id}>
                      <div
                        onDragOver={(e) => { e.preventDefault(); if (dragKey && dragOverInitId !== g.initiative.id) setDragOverInitId(g.initiative.id); }}
                        onDragLeave={() => setDragOverInitId((id) => (id === g.initiative.id ? null : id))}
                        onDrop={(e) => onDropOnInitiative(e, lane.product, g.initiative.id)}
                        style={{ gridColumn: `1 / span ${weekCount + PAST_WEEKS}`, gridRow: g.headerRow, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6, padding: "0 8px", margin: "2px 2px 0", borderRadius: 4, background: isDragOver ? style.subtle : "transparent", color: style.text, fontSize: 11.5, fontWeight: 700, fontFamily: "'Inter Tight', sans-serif", zIndex: 1, overflow: "hidden", transition: "background 0.1s" }}
                      >
                        {canCreateCard && (
                          <button
                            onClick={() => deleteInitiative(g.initiative.id)}
                            title="Excluir feature"
                            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, flexShrink: 0, borderRadius: 4, border: "none", background: "transparent", color: style.text, cursor: "pointer", opacity: 0.8 }}
                          >
                            <X size={11} />
                          </button>
                        )}
                      </div>
                      {g.items.map((e) => (
                        <div key={e.key} style={{ gridColumn: `${colOf(e.startWeek)} / span ${e.durationWeeks}`, gridRow: g.bodyStartRow + g.rowOf[e.key], display: "flex", alignItems: "center", zIndex: 1 }}>
                          <EpicBar epic={e} onDragStart={onDragStart} onOpen={() => openItem(e)} onResize={resizeEpic} onRemove={removeFromGantt} canEdit={ownsCard(e)} />
                        </div>
                      ))}
                      <div style={{ gridColumn: "1 / -1", gridRow: g.headerRow + initRowSpan, borderTop: `1px dashed ${style.primary}`, pointerEvents: "none" }} />
                    </React.Fragment>
                    );
                  })}
                  {lane.unassigned.map((e) => (
                    <div key={e.key} style={{ gridColumn: `${colOf(e.startWeek)} / span ${e.durationWeeks}`, gridRow: lane.unassignedStartRow + lane.unassignedRowOf[e.key], display: "flex", alignItems: "center", zIndex: 1 }}>
                      <EpicBar epic={e} onDragStart={onDragStart} onOpen={() => openItem(e)} onResize={resizeEpic} onRemove={removeFromGantt} canEdit={ownsCard(e)} showAssignee={!singleCol} />
                    </div>
                  ))}
                </React.Fragment>
              );
            })}

            <div
              style={{
                position: "absolute", top: 0, bottom: 0,
                left: `calc((${PAST_WEEKS + Math.min(daysBetween(startOfWeek(NOW_DATE), NOW_DATE), 4) / 5}) * 100% / ${weekCount + PAST_WEEKS})`,
                borderLeft: "1.5px dashed #5166e6", opacity: 0.7, zIndex: 2, pointerEvents: "none",
              }}
            />
            {GANTT_MARKERS.map((date, i) => (
              <div
                key={i}
                style={{
                  position: "absolute", top: 0, bottom: 0,
                  left: `calc((${PAST_WEEKS + daysBetween(startOfWeek(NOW_DATE), startOfWeek(date)) / 7 + Math.min(daysBetween(startOfWeek(date), date), 4) / 5}) * 100% / ${weekCount + PAST_WEEKS})`,
                  borderLeft: "1.5px dashed #e5484d", opacity: 0.8, zIndex: 2, pointerEvents: "none",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Camada 1 — Produtos: a fila de Produto */}
      <div onDragOver={(e) => e.preventDefault()} onDrop={onDropFilaProduto} style={{ padding: "18px 24px", borderBottom: `1px solid ${T.border1}` }}>
        {layerHeader("produtos", "Produtos", filaProdutoShown.length, `Próximas prioridades de Produto, na ordem em que vamos trabalhar. Entram sozinhos os cards em ${QUEUE_STATUS_MAP.produto.join(", ")}; o que você mover à mão não é desfeito. Arraste para reordenar ou para o Gantt.`)}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minHeight: 56, borderRadius: 10, border: `1px dashed ${T.border2}`, padding: 8 }}>
          {filaProdutoShown.length === 0 && <span style={{ fontSize: 11.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Nada na fila de Produto. Marque "Fila Produto" num card de Projetos ou arraste para cá.</span>}
          {filaProdutoShown.map((e) => (
            <PrioCard
              key={e.key} epic={e} onDragStart={onDragStart} onOpen={() => openItem(e)}
              onAdd={e.project && ownsCard(e) ? addToGantt : undefined}
              onDragOverCard={onFilaProdutoDragOverCard} onDropOnCard={onFilaProdutoDropOnCard}
              onDragEndCard={() => setFilaProdutoDropInfo(null)}
              dropIndicator={filaProdutoDropInfo?.key === e.key ? filaProdutoDropInfo.position : null}
              canDrag={ownsCard(e)}
            />
          ))}
        </div>
      </div>

      {/* Camada 2 — UX: a fila de UX */}
      <div onDragOver={(e) => e.preventDefault()} onDrop={onDropFilaUx} style={{ padding: "18px 24px", borderBottom: `1px solid ${T.border1}` }}>
        {layerHeader("ux", "UX", filaUxShown.length, `Próximas prioridades de UX, na ordem em que vamos trabalhar. Entram sozinhos os cards em ${QUEUE_STATUS_MAP.ux.join(", ")}; o que você mover à mão não é desfeito. Arraste para reordenar ou para o Gantt.`)}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minHeight: 56, borderRadius: 10, border: `1px dashed ${T.border2}`, padding: 8 }}>
          {filaUxShown.length === 0 && <span style={{ fontSize: 11.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Nada na fila de UX. Marque "Fila UX" num card de Projetos ou arraste para cá.</span>}
          {filaUxShown.map((e) => (
            <PrioCard
              key={e.key} epic={e} onDragStart={onDragStart} onOpen={() => openItem(e)}
              onAdd={e.project && ownsCard(e) ? addToGantt : undefined}
              onDragOverCard={onFilaUxDragOverCard} onDropOnCard={onFilaUxDropOnCard}
              onDragEndCard={() => setFilaUxDropInfo(null)}
              dropIndicator={filaUxDropInfo?.key === e.key ? filaUxDropInfo.position : null}
              canDrag={ownsCard(e)}
            />
          ))}
        </div>
      </div>

      {/* Camada 3 — Projetos: priorização por projeto, ou tarefas/feitos para agendar */}
      <div onDragOver={(e) => e.preventDefault()} onDrop={browsing ? undefined : onDropPrio} style={{ padding: "18px 24px 24px" }}>
        {layerHeader("projetos", "Projetos", projetosList.length, browsing
          ? `${{ epics: "Épicos", tasks: "Tarefas", stories: "Stories", bugs: "Bugs" }[pf.kind]} ${pf.state === "done" ? "já feitos" : "em aberto"} fora do Gantt, por projeto, do status mais avançado ao Backlog e, no mesmo status, ${pf.sort === "asc" ? "dos mais antigos" : "dos mais recentes"} para ${pf.sort === "asc" ? "os mais recentes" : "os mais antigos"} (data de ${pf.state === "done" ? "conclusão" : "criação"}). Marque "Gantt" ou arraste para colocar no Roadmap.`
          : 'Épicos para priorizar, por projeto. Marque "Fila Produto" ou "Fila UX", ou arraste para a camada.')}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {projetosGroups.length === 0 && <p style={{ fontSize: 12, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Nada aqui com esse filtro.</p>}
          {projetosGroups.map((group) => (
            <div key={group.product}>
              <div className="flex items-center" style={{ gap: 6, marginBottom: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: (PRODUCT_STYLE[group.product] || PRODUCT_STYLE["Backoffice"]).primary, display: "inline-block" }} />
                <span style={{ fontSize: 11.5, fontWeight: 600, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>{group.product}</span>
                <span style={{ fontSize: 11, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>({group.items.length})</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minHeight: 40, borderRadius: 10, border: `1px dashed ${T.border2}`, padding: 8 }}>
                {group.items.length === 0 && <span style={{ fontSize: 11.5, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>Nenhum épico</span>}
                {browsing && BOARDS.map((board, i) => {
                  const inBoard = group.items.filter((e) => boardOf(e) === board.id);
                  if (!inBoard.length) return null;
                  return (
                    <div key={board.id} style={{ flex: "1 1 100%", minWidth: 0 }}>
                      <div className="flex items-center" style={{ gap: 6, marginBottom: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: T.ink1, fontFamily: "'Inter Tight', sans-serif" }}>{board.label}</span>
                        <span style={{ fontSize: 11, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>({inBoard.length})</span>
                        <span style={{ flex: 1, borderTop: `1px dashed ${T.border2}` }} />
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {inBoard.map((e) => (
                          <PrioCard
                            key={e.key} epic={e} onDragStart={onDragStart}
                            onOpen={() => openItem(e)}
                            onAdd={e.project && ownsCard(e) ? addToGantt : undefined}
                            onMoveToFilaProduto={ownsCard(e) && !isEpicDone(e) ? moveToFilaProduto : undefined}
                            onMoveToFilaUx={ownsCard(e) && !isEpicDone(e) ? moveToFilaUx : undefined}
                            canDrag={ownsCard(e)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
                {!browsing && group.items.map((e) => (
                  <PrioCard
                    key={e.key} epic={e} onDragStart={onDragStart} onOpen={() => openItem(e)}
                    onAdd={e.project && ownsCard(e) ? addToGantt : undefined}
                    onMoveToFilaProduto={ownsCard(e) ? moveToFilaProduto : undefined}
                    onMoveToFilaUx={ownsCard(e) ? moveToFilaUx : undefined}
                    onDragOverCard={onPrioDragOverCard} onDropOnCard={onPrioDropOnCard}
                    onDragEndCard={() => setPrioDropInfo(null)}
                    dropIndicator={prioDropInfo?.key === e.key ? prioDropInfo.position : null}
                    canDrag={ownsCard(e)}
                  />
                ))}
              </div>
            </div>
          ))}
          {browsing && projetosList.length > projetosShown.length && (
            <button onClick={() => setLayerFilter("projetos", { limit: pf.limit + 40 })} style={{ alignSelf: "flex-start", border: "none", background: "none", color: "#5166e6", fontSize: 12, cursor: "pointer", fontFamily: "'Inter Tight', sans-serif" }}>
              Mostrar mais {projetosList.length - projetosShown.length}
            </button>
          )}
        </div>
      </div>

      <EpicDrawer epic={openEpic} weeks={weeks} onClose={() => setOpenKey(null)} onSave={saveDrawer} onDelete={deleteEpic} canEdit={ownsCard(openEpic)} jiraConfigured={jiraConfigured === true} />

      {showAddInitiative && (
        <div onClick={() => setShowAddInitiative(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 12, padding: 20, width: 320, boxShadow: T.cardShadow }}>
            <h3 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 15, color: T.ink0, marginBottom: 14 }}>Nova feature</h3>

            <p style={{ fontSize: 12, fontWeight: 500, color: T.ink1, marginBottom: 6, fontFamily: "'Inter Tight', sans-serif" }}>Nome</p>
            <input
              autoFocus value={newInitName} onChange={(e) => setNewInitName(e.target.value)}
              placeholder="Nome da feature (ex.: Calculadora)"
              style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg0, color: T.ink0, fontSize: 13, padding: "8px 10px", fontFamily: "'Inter Tight', sans-serif" }}
            />

            <p style={{ fontSize: 12, fontWeight: 500, color: T.ink1, marginTop: 14, marginBottom: 6, fontFamily: "'Inter Tight', sans-serif" }}>Produto</p>
            <select
              value={newInitProduct || products[0] || ""} onChange={(e) => setNewInitProduct(e.target.value)}
              style={{ width: "100%", borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg0, color: T.ink0, fontSize: 13, padding: "7px 8px", fontFamily: "'Inter Tight', sans-serif" }}
            >
              {products.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>

            {newInitError && <p style={{ marginTop: 10, fontSize: 12, color: "#e08585" }}>{newInitError}</p>}

            <div className="flex items-center justify-between" style={{ marginTop: 20 }}>
              <button onClick={() => setShowAddInitiative(false)} style={{ fontSize: 12, color: T.ink1, background: "none", border: "none", cursor: "pointer", fontFamily: "'Inter Tight', sans-serif" }}>Cancelar</button>
              <button
                onClick={async () => {
                  const name = newInitName.trim();
                  if (!name) return;
                  const r = await createInitiative(name, newInitProduct || products[0]);
                  if (r.ok) { setShowAddInitiative(false); setNewInitName(""); }
                  else setNewInitError(r.message || "Não foi possível criar a feature.");
                }}
                style={{ borderRadius: 8, padding: "7px 14px", fontSize: 12.5, fontWeight: 600, border: "none", cursor: "pointer", background: "#5166e6", color: "#fff", fontFamily: "'Inter Tight', sans-serif" }}
              >
                Criar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </OkrLinkCtx.Provider>
  );
}

/* =====================================================================
   ENTREGAS — o que foi concluído no Gantt, semana a semana: uma aba por
   produto, uma layer por feature, um card por entrega. As próximas semanas
   mostram o que está previsto para terminar nelas.
   ===================================================================== */

/** Segunda-feira da semana em que o item foi entregue: a escolhida à mão
    (arrastando no Gantt ou em Entregas), senão a da data de conclusão. */
function doneWeekOf(item, pos) {
  const manual = (pos && pos.doneWeek) || item.doneWeek;
  if (manual) return new Date(`${manual}T00:00:00`);
  const d = parseBRDate(item.dataConcl);
  return d ? startOfWeek(d) : null;
}

/** Semana da entrega; sem data nenhuma, a semana em que a barra termina no
    Gantt (startWeek é relativo à semana atual). */
function deliveryWeek(item, now) {
  const done = doneWeekOf(item);
  if (done) return { week: done, byGantt: false };
  const end = item.startWeek + (item.durationWeeks || 2) - 1;
  return { week: addDays(startOfWeek(now), end * 7), byGantt: true };
}

const NO_FEATURE = "__sem_feature__";
/** Quantas semanas à frente da atual a tela mostra (com o que está previsto). */
const DELIVERY_AHEAD_WEEKS = 2;
/** "2 entregas · 1 prevista" */
function deliveryCountLabel(items) {
  const done = items.filter((e) => !e.planned).length;
  const planned = items.length - done;
  const parts = [];
  if (done || !planned) parts.push(`${done} ${done === 1 ? "entrega" : "entregas"}`);
  if (planned) parts.push(`${planned} ${planned === 1 ? "prevista" : "previstas"}`);
  return parts.join(" · ");
}

function deliveryCardTitle(item) {
  if (item.queue) return `${item.queue}: ainda não está no Gantt. Arraste para uma semana para agendar`;
  if (item.upcoming) return "Previsto para depois das próximas semanas: a barra termina mais à frente no Gantt";
  if (item.planned) return "Previsto: ainda não concluído, a barra termina nesta semana no Gantt";
  if (item.doneWeek) return "Semana escolhida à mão (arrastando aqui ou no Gantt)";
  if (item.byGantt) return "Sem data de conclusão no Jira: semana em que a barra termina no Gantt";
  if (item.dataConclFromIssues) return "Épico sem data de conclusão: data da última issue dele concluída";
  return undefined;
}

/** Tempo de desenvolvimento do card: semanas que a barra ocupa (− / +), com os
    mesmos limites do Gantt (1 a 12 semanas). */
const DEV_WEEKS_MIN = 1;
const DEV_WEEKS_MAX = 12;
function DevTimeControl({ item, onResize }) {
  const { T } = useTheme();
  const weeks = item.durationWeeks || 2;
  const btn = (delta, disabled, label, Icon) => (
    <button
      type="button" disabled={disabled} aria-label={label} title={label}
      onClick={(e) => { e.stopPropagation(); onResize(item, delta); }}
      onMouseDown={(e) => e.stopPropagation()}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, padding: 0, border: `1px solid ${T.border2}`, borderRadius: 4, background: T.bg2, color: T.ink1, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.4 : 1 }}
    >
      <Icon size={10} />
    </button>
  );
  return (
    <span className="flex items-center" title="Tempo de desenvolvimento: semanas que o card ocupa" style={{ gap: 3, flexShrink: 0 }}>
      {btn(-1, weeks <= DEV_WEEKS_MIN, "Reduzir o tempo de desenvolvimento em 1 semana", Minus)}
      <span style={{ minWidth: 34, textAlign: "center", fontSize: 10.5, fontWeight: 600, color: T.ink1 }}>{weeks} sem</span>
      {btn(1, weeks >= DEV_WEEKS_MAX, "Aumentar o tempo de desenvolvimento em 1 semana", Plus)}
    </span>
  );
}

/** Data de conclusão para o card: a do Jira (dd/mm/aaaa) quando existe; senão a
    semana da entrega (escolhida à mão ou pela barra do Gantt); previsto mostra a
    semana prevista. */
function deliveryDateLabel(item) {
  const full = (d) => d.toLocaleDateString("pt-BR");
  if (item.planned) return item.week ? `Previsto: semana de ${fmtWeek(item.week)}` : "Previsto: depois das próximas semanas";
  const d = !item.doneWeek && parseBRDate(item.dataConcl);
  if (d) return `Concluído em ${full(d)}`;
  return item.week ? `Concluído na semana de ${fmtWeek(item.week)}` : "Sem data de conclusão";
}

function DeliveryCard({ item, canDrag, onDragStart, onDragEnd, onOpen, canReorder, onHandleDragStart, onHandleDragEnd, indicator, onResize, onBack }) {
  const { T, PRODUCT_STYLE } = useTheme();
  const prod = PRODUCT_STYLE[item.lane || item.roadmapLane] || PRODUCT_STYLE["Backoffice"];
  const kind = isEpicItem(item) ? "Épico" : item.type || "Issue";
  return (
    <div
      onClick={() => onOpen(item)} className="pp-card"
      draggable={canDrag} onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", item.key); onDragStart(item); }} onDragEnd={onDragEnd}
      title={deliveryCardTitle(item)}
      style={{ position: "relative", display: "block", textDecoration: "none", cursor: canDrag ? "grab" : "pointer", background: item.planned ? "transparent" : T.bg1, boxShadow: item.planned ? "none" : T.cardShadow, borderRadius: 10, padding: "8px 10px", border: `1px ${item.planned ? "dashed" : "solid"} ${item.planned ? `${prod.primary}88` : T.border2}`, borderLeft: `3px ${item.planned ? "dashed" : "solid"} ${prod.primary}`, fontFamily: "'Inter Tight', sans-serif" }}
    >
      {indicator && <span style={{ position: "absolute", left: 0, right: 0, height: 3, borderRadius: 2, background: prod.primary, ...(indicator === "before" ? { top: -6 } : { bottom: -6 }) }} />}
      <div className="flex items-center justify-between" style={{ gap: 6 }}>
        <span className="flex items-center" style={{ gap: 4, minWidth: 0 }}>
          {canReorder && (
            <span
              draggable title="Arraste para cima ou para baixo para mudar a prioridade"
              onClick={(e) => e.stopPropagation()}
              onDragStart={(e) => { e.stopPropagation(); onHandleDragStart(e, item); }} onDragEnd={onHandleDragEnd}
              style={{ display: "flex", cursor: "grab", color: T.ink2, marginLeft: -4 }}
            >
              <GripVertical size={13} />
            </span>
          )}
          {item.key.startsWith("NOVO-") ? (
            <span style={{ fontSize: 10.5, fontWeight: 500, color: T.ink1 }}>{item.key}</span>
          ) : (
            <a href={jiraUrl(item.key)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} style={{ fontSize: 10.5, fontWeight: 500, color: T.ink1, textDecoration: "none" }}>{item.key}</a>
          )}
        </span>
        <span style={{ fontSize: 9.5, fontWeight: 600, color: prod.text, background: prod.subtle, borderRadius: 999, padding: "1px 7px" }}>{kind}</span>
      </div>
      <p style={{ margin: "4px 0 6px", fontSize: 12, fontWeight: 500, color: T.ink0, lineHeight: 1.35, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {item.summary}
      </p>
      <div className="flex items-center justify-between" style={{ gap: 6, fontSize: 10.5, color: T.ink2 }}>
        <span className="flex items-center" style={{ gap: 5, minWidth: 0 }}>
          {item.assignee && (
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, borderRadius: 999, background: prod.primary, color: "#fff", fontSize: 7.5, fontWeight: 700, textTransform: "uppercase", flexShrink: 0 }}>
              {initials(item.assignee)}
            </span>
          )}
          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.assignee ? shortName(item.assignee) : "Sem responsável"}</span>
        </span>
        {onResize && <DevTimeControl item={item} onResize={onResize} />}
        {onBack && (
          <button type="button" title="Voltar para o Backlog (sai do Gantt e de Entregas)" aria-label="Voltar para o Backlog" onClick={(e) => { e.stopPropagation(); onBack(item); }} onMouseDown={(e) => e.stopPropagation()}
            style={{ display: "flex", alignItems: "center", gap: 3, padding: "1px 5px", border: `1px solid ${T.border2}`, borderRadius: 4, background: T.bg2, color: T.ink1, fontSize: 10, cursor: "pointer", flexShrink: 0 }}>
            <Undo2 size={10} /> Backlog
          </button>
        )}
        {item.planned ? (
          <span className="flex items-center" style={{ gap: 3, color: T.ink2, flexShrink: 0 }}>
            <Calendar size={11} /> {item.queue || item.status || "Previsto"}
          </span>
        ) : (
          <span className="flex items-center" style={{ gap: 3, color: DONE_COLOR, flexShrink: 0 }}>
            <Check size={11} /> {item.doneWeek ? "movido" : item.dataConcl ? item.dataConcl.split(" ")[0].slice(0, 5) : "Gantt"}
          </span>
        )}
      </div>
      <div className="flex items-center" style={{ gap: 6, marginTop: 6, fontSize: 10.5, color: T.ink2, flexWrap: "wrap" }}>
        {item.status && <span title="Status no Jira" style={{ fontWeight: 600, color: prod.text, background: prod.subtle, borderRadius: 999, padding: "1px 7px", whiteSpace: "nowrap" }}>{item.status}</span>}
        <span>{deliveryDateLabel(item)}</span>
      </div>
    </div>
  );
}

function DeliveriesScreen() {
  const { T, PRODUCT_STYLE } = useTheme();
  const now = useNow();
  const products = useProducts();
  const { epics, tasks, positions, customEpicsShown, updatePosition, filaProdutoOrder, filaUxOrder } = useData();
  const { ownsCard, canWriteShared } = useAuth();
  const { items: planningItems, create: planCreate, update: planUpdate } = usePlanning();
  const { initiatives, initiativeByEpicKey } = useRoadmapFeatures();
  // Arrastar um card para outra semana move a barra no Gantt: ela passa a
  // terminar nessa semana. Concluído só vai para semanas até a atual (e a
  // semana fica gravada como a da entrega); previsto, da atual em diante.
  const [dragItem, setDragItem] = useState(null);
  const [dropIdx, setDropIdx] = useState(null); // coluna (semana) em que o card começaria
  // Prioridade: arrastar a alça do card para cima ou para baixo, dentro da mesma feature.
  const [prioDrag, setPrioDrag] = useState(null); // { key, rowId }
  const [prioOver, setPrioOver] = useState(null); // { key, position: "before" | "after" }
  const [prioError, setPrioError] = useState(null);
  const gridRef = useRef(null);
  // Clicar num card abre o mesmo drawer dos outros cards (detalhes e decisões).
  const [openKey, setOpenKey] = useState(null);

  // Mesmo recorte do Gantt: épicos (planilha + criados aqui) e as tarefas que
  // alguém agendou; entrega = o que está numa raia e foi concluído. Previsto =
  // o que não foi concluído e tem a barra terminando entre esta semana e as
  // próximas DELIVERY_AHEAD_WEEKS. "Próximas entregas" (week: null) guarda o
  // que vem depois disso no Gantt e tudo o que está nas filas de Produto e UX.
  const delivered = useMemo(() => {
    const pool = [...mergeCustomEpics(epics, customEpicsShown), ...(tasks || [])];
    const seen = new Set();
    const queueOf = {};
    filaProdutoOrder.forEach((k) => { queueOf[k] = "Fila Produto"; });
    filaUxOrder.forEach((k) => { queueOf[k] = queueOf[k] ? "Fila Produto e UX" : "Fila UX"; });
    return pool
      .filter((e) => !seen.has(e.key) && seen.add(e.key))
      .map((e) => ({ ...e, ...(positions[e.key] || {}) }))
      .flatMap((e) => {
        const scheduled = e.roadmapLane && e.startWeek != null;
        if (scheduled) {
          // `week` é a semana em que termina (a da entrega) e `start` a em que
          // começa: o card ocupa todas as semanas entre as duas, como no Gantt.
          const thisMonday = startOfWeek(now);
          const duration = e.durationWeeks || 2;
          if (isEpicDone(e)) {
            const done = deliveryWeek(e, now);
            return [{ ...e, lane: e.roadmapLane, ...done, start: addDays(done.week, -(duration - 1) * 7) }];
          }
          const end = e.startWeek + duration - 1;
          if (end < 0) return [];
          if (end > DELIVERY_AHEAD_WEEKS) return [{ ...e, lane: e.roadmapLane, week: null, planned: true, upcoming: true }];
          return [{ ...e, lane: e.roadmapLane, week: addDays(thisMonday, end * 7), start: addDays(thisMonday, e.startWeek * 7), planned: true }];
        }
        // Fora do Gantt, mas numa fila: ainda por vir.
        if (queueOf[e.key] && e.project && !isEpicDone(e)) return [{ ...e, lane: e.project, week: null, planned: true, upcoming: true, queue: queueOf[e.key] }];
        // Story/spike do Seller concluída, mesmo fora do Gantt, é entrega: na semana da data de conclusão.
        if (isSellerStoryOrSpike(e) && isEpicDone(e)) {
          const week = doneWeekOf(e);
          if (!week) return [];
          return [{ ...e, lane: e.project, week, start: addDays(week, -((e.durationWeeks || 2) - 1) * 7) }];
        }
        return [];
      });
  }, [epics, tasks, positions, customEpicsShown, filaProdutoOrder, filaUxOrder, now]);

  const countByProduct = useMemo(() => {
    const c = {};
    delivered.forEach((e) => { (c[e.lane] = c[e.lane] || []).push(e); });
    return c;
  }, [delivered]);
  const tabs = useMemo(() => [...products.filter((p) => countByProduct[p]), ...Object.keys(countByProduct).filter((p) => !products.includes(p))], [products, countByProduct]);
  const [picked, setPicked] = useState(null);
  const product = tabs.includes(picked) ? picked : tabs[0];

  // Prioridade manual do produto (só o superusuário grava): quem está na lista
  // vem primeiro, na ordem dela; o resto segue a ordem de status.
  const prioDoc = (planningItems.priorities || []).find((d) => d.product === product);
  const prioKeys = useMemo(() => (prioDoc ? prioDoc.cardKeys || [] : []), [prioDoc]);

  const board = useMemo(() => {
    const items = delivered.filter((e) => e.lane === product).sort(comparePriority(prioKeys, byStatusBackToFront));
    // Toda semana, da primeira entrega até DELIVERY_AHEAD_WEEKS depois da
    // atual, sem pular as vazias (sempre ao menos a semana anterior).
    const current = startOfWeek(now);
    const first = items.reduce((min, e) => {
      const from = e.start || e.week;
      return from && from < min ? from : min;
    }, addDays(current, -7));
    const weekTimes = [];
    for (let w = first; w <= addDays(current, DELIVERY_AHEAD_WEEKS * 7); w = addDays(w, 7)) weekTimes.push(w.getTime());
    const lastIdx = weekTimes.length - 1;
    const idxOf = (d) => Math.min(lastIdx, Math.max(0, Math.round((startOfWeek(d) - first) / (7 * 86400000))));
    const layers = {};
    items.forEach((e) => {
      const f = initiativeByEpicKey[e.key];
      const id = f ? f.id : NO_FEATURE;
      if (!layers[id]) layers[id] = { id, name: f ? f.name : "Sem feature", items: [] };
      layers[id].items.push(e);
    });
    // Na ordem das features do Gantt; "Sem feature" por último.
    const order = initiatives.map((i) => i.id);
    const rows = Object.values(layers).sort((a, b) => {
      if (a.id === NO_FEATURE) return 1;
      if (b.id === NO_FEATURE) return -1;
      return order.indexOf(a.id) - order.indexOf(b.id);
    });
    // Cada card ocupa as colunas de `start` a `end`; os que se sobrepõem vão
    // para sub-linhas diferentes dentro da linha da feature. Cada card de
    // "Próximas entregas" ocupa a própria linha (uma célula alta esticaria as
    // sub-linhas e abriria vãos entre os cards da semana), e a feature seguinte
    // só começa depois de todas as linhas que esta usa.
    rows.forEach((row) => {
      row.cards = row.items.filter((e) => e.week).map((e) => ({ item: e, start: idxOf(e.start || e.week), end: idxOf(e.week) }));
      row.upcoming = row.items.filter((e) => e.upcoming);
    });
    const placed = layoutFeatureRows(rows.map((row) => ({ cards: row.cards.map((c) => ({ key: c.item.key, start: c.start, end: c.end })), upcomingCount: row.upcoming.length })), 2); // a linha 1 é o cabeçalho
    rows.forEach((row, i) => Object.assign(row, placed[i]));
    return { weekTimes, rows, items };
  }, [delivered, product, initiatives, initiativeByEpicKey, now, prioKeys]);

  const prod = product ? PRODUCT_STYLE[product] : null;
  const FEATURE_COL_PX = 180;
  const VISIBLE_WEEKS = 3;
  const thisWeek = startOfWeek(now).getTime();

  // Cabem 3 semanas na tela (anterior, atual, próxima): a largura da coluna
  // acompanha a do quadro.
  const scrollRef = useRef(null);
  const [boardWidth, setBoardWidth] = useState(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setBoardWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabs.length > 0]);
  const weekColPx = Math.max(200, Math.floor((boardWidth - FEATURE_COL_PX) / VISIBLE_WEEKS));
  // Abre com a semana atual no centro: a anterior encosta na coluna de features.
  const prevWeekIndex = board.weekTimes.indexOf(addDays(startOfWeek(now), -7).getTime());
  // O card ocupa `durationWeeks` semanas a partir da coluna em que é solto, como
  // no Gantt. Concluído tem de terminar até a semana atual; previsto, terminar
  // nela ou depois.
  const dragDuration = dragItem ? dragItem.durationWeeks || 2 : 1;
  const dropIdxAt = (e) => {
    if (!gridRef.current) return null;
    const i = Math.floor((e.clientX - gridRef.current.getBoundingClientRect().left - FEATURE_COL_PX) / weekColPx);
    return i >= 0 && i < board.weekTimes.length ? i : null;
  };
  const canDropAt = (i) => {
    if (!dragItem || i === null) return false;
    const startT = board.weekTimes[i];
    if (dragItem.start && startT === dragItem.start.getTime()) return false;
    const endT = addDays(new Date(startT), (dragDuration - 1) * 7).getTime();
    return dragItem.planned ? endT >= thisWeek : endT <= thisWeek;
  };
  const moveToWeek = (item, i) => {
    const duration = item.durationWeeks || 2;
    const startT = board.weekTimes[i];
    const patch = { roadmapLane: item.lane, startWeek: Math.max(-104, Math.round((startT - thisWeek) / (7 * 86400000))), durationWeeks: duration };
    if (!item.planned) patch.doneWeek = mondayISO(addDays(new Date(startT), (duration - 1) * 7));
    updatePosition(item.key, patch);
  };
  // Aumentar ou reduzir o tempo de desenvolvimento muda `durationWeeks`. Concluído
  // mantém a semana da entrega e o início recua ou avança; previsto mantém o
  // início e a entrega recua ou avança (como o +/- do Gantt).
  const resizeDelivery = (item, delta) => {
    const duration = Math.max(DEV_WEEKS_MIN, Math.min(DEV_WEEKS_MAX, (item.durationWeeks || 2) + delta));
    if (duration === (item.durationWeeks || 2)) return;
    const patch = { durationWeeks: duration };
    if (!item.planned && item.week) {
      const endIdx = Math.round((item.week - new Date(thisWeek)) / (7 * 86400000));
      patch.startWeek = Math.max(-104, endIdx - duration + 1);
      patch.doneWeek = mondayISO(item.week);
    }
    updatePosition(item.key, patch);
  };
  const backToBacklog = (item) => updatePosition(item.key, { roadmapLane: null, startWeek: null });
  const canBack = (e) => ownsCard(e) && !e.queue && e.planned && isSellerStoryOrSpike(e);
  const endDrag = () => { setDragItem(null); setDropIdx(null); };
  const endPrioDrag = () => { setPrioDrag(null); setPrioOver(null); };
  const savePriority = async (cardKeys) => {
    setPrioError(null);
    const r = prioDoc ? await planUpdate("priorities", prioDoc.id, { cardKeys }) : await planCreate("priorities", { name: product, product, cardKeys });
    if (!r.ok) setPrioError(r.message || "Não foi possível salvar a prioridade");
  };
  const reorder = (draggedKey, targetKey, position) => {
    const next = reorderKeys(board.items.map((e) => e.key), draggedKey, targetKey, position);
    savePriority(mergePriority(next, prioKeys));
  };
  const onHandleDragStart = (e, item, rowId) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", item.key);
    const card = e.currentTarget.closest(".pp-card");
    if (card) e.dataTransfer.setDragImage(card, 16, 16);
    setDragItem(null);
    setPrioDrag({ key: item.key, rowId });
  };
  // Soltar a alça sobre outro card da mesma feature: antes ou depois, pela metade de cima ou de baixo.
  const prioDropProps = (item, rowId) => ({
    onDragOver: (e) => {
      if (!prioDrag || prioDrag.rowId !== rowId || prioDrag.key === item.key) return;
      e.preventDefault(); e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      const position = e.clientY - rect.top < rect.height / 2 ? "before" : "after";
      if (!prioOver || prioOver.key !== item.key || prioOver.position !== position) setPrioOver({ key: item.key, position });
    },
    onDrop: (e) => {
      if (!prioDrag || prioDrag.rowId !== rowId) return;
      e.preventDefault(); e.stopPropagation();
      if (prioDrag.key !== item.key) reorder(prioDrag.key, item.key, prioOver && prioOver.key === item.key ? prioOver.position : "before");
      endPrioDrag();
    },
  });
  useEffect(() => {
    if (scrollRef.current && prevWeekIndex >= 0) scrollRef.current.scrollLeft = prevWeekIndex * weekColPx;
  }, [product, prevWeekIndex, weekColPx]);

  return (
    <ScreenShell>
      <PageTitle title="Entregas" sub={`O que foi concluído no Gantt, semana a semana, e o previsto até ${DELIVERY_AHEAD_WEEKS} semanas à frente. O que vem depois, e o que está nas filas de Produto e UX, fica em Próximas entregas.`} />
      {tabs.length === 0 ? (
        <Muted>Nenhuma entrega ainda: itens concluídos, ou previstos para as próximas semanas, aparecem aqui quando estão numa raia do Gantt.</Muted>
      ) : (
        <>
          <div className="flex items-center" role="tablist" style={{ gap: 4, borderBottom: `1px solid ${T.border2}`, marginBottom: 16, overflowX: "auto" }}>
            {tabs.map((p) => {
              const active = p === product;
              const st = PRODUCT_STYLE[p];
              return (
                <button
                  key={p} role="tab" aria-selected={active} onClick={() => setPicked(p)}
                  style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 12px", marginBottom: -1, border: "none", borderBottom: `2px solid ${active ? st.primary : "transparent"}`, background: "transparent", color: active ? T.ink0 : T.ink1, fontSize: 13, fontWeight: active ? 600 : 500, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "'Inter Tight', sans-serif" }}
                >
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: st.primary }} />
                  {p}
                  <span title={deliveryCountLabel(countByProduct[p])} style={{ fontSize: 11, color: T.ink2, background: T.bg2, borderRadius: 999, padding: "0 7px" }}>{countByProduct[p].filter((e) => !e.planned).length}</span>
                </button>
              );
            })}
          </div>

          <div ref={scrollRef} className="pp-scroll" style={{ overflow: "auto", maxHeight: "calc(100vh - 230px)", border: `1px solid ${T.border2}`, borderRadius: 12, background: T.bg0 }}>
            <div
              ref={gridRef}
              onDragOver={(e) => {
                const i = dropIdxAt(e);
                if (canDropAt(i)) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (dropIdx !== i) setDropIdx(i); } else if (dropIdx !== null) setDropIdx(null);
              }}
              onDrop={(e) => { e.preventDefault(); const i = dropIdxAt(e); if (canDropAt(i)) moveToWeek(dragItem, i); endDrag(); }}
              style={{ display: "grid", gridTemplateColumns: `${FEATURE_COL_PX}px repeat(${board.weekTimes.length + 1}, ${weekColPx}px)`, width: FEATURE_COL_PX + (board.weekTimes.length + 1) * weekColPx }}
            >
              <div style={{ gridRow: 1, gridColumn: 1, position: "sticky", top: 0, left: 0, zIndex: 4, background: T.bg1, borderBottom: `1px solid ${T.border2}`, borderRight: `1px solid ${T.border2}`, padding: "10px 12px", fontSize: 11, fontWeight: 600, color: T.ink2 }}>
                Feature
              </div>
              {board.weekTimes.map((t, wi) => {
                const inWeek = board.items.filter((e) => e.week && e.week.getTime() === t);
                return (
                  <div key={t} style={{ gridRow: 1, gridColumn: wi + 2, position: "sticky", top: 0, zIndex: 3, background: T.bg1, borderBottom: `1px solid ${T.border2}`, borderRight: `1px solid ${T.border1}`, padding: "10px 12px", display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: t === thisWeek ? prod.primary : T.ink0 }}>
                      Semana de {fmtWeek(new Date(t))}{t === thisWeek ? " · atual" : ""}
                    </span>
                    <span style={{ fontSize: 11, color: T.ink2 }}>{deliveryCountLabel(inWeek)}</span>
                  </div>
                );
              })}
              <div style={{ gridRow: 1, gridColumn: board.weekTimes.length + 2, position: "sticky", top: 0, zIndex: 3, background: T.bg1, borderBottom: `1px solid ${T.border2}`, borderLeft: `2px solid ${prod.primary}66`, padding: "10px 12px", display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: T.ink0 }}>Próximas entregas</span>
                <span style={{ fontSize: 11, color: T.ink2 }}>{deliveryCountLabel(board.items.filter((e) => e.upcoming))}</span>
              </div>
              {board.rows.map((row) => {
                const span = `${row.gridRow} / span ${row.rowCount}`;
                return (
                  <React.Fragment key={row.id}>
                    <div style={{ gridRow: span, gridColumn: 1, position: "sticky", left: 0, zIndex: 1, background: T.bg1, borderBottom: `1px dashed ${prod.primary}66`, borderRight: `1px solid ${T.border2}`, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 3 }}>
                      <span className="flex items-center" style={{ gap: 6, fontSize: 12.5, fontWeight: 600, color: row.id === NO_FEATURE ? T.ink2 : T.ink0 }}>
                        <Layers size={13} style={{ color: prod.primary, flexShrink: 0 }} /> {row.name}
                      </span>
                      <span style={{ fontSize: 11, color: T.ink2 }}>{deliveryCountLabel(row.items)}</span>
                    </div>
                    {board.weekTimes.map((t, wi) => {
                      const dropping = dropIdx !== null && wi >= dropIdx && wi < dropIdx + dragDuration;
                      return (
                        <div
                          key={t}
                          style={{ gridRow: span, gridColumn: wi + 2, borderBottom: `1px dashed ${prod.primary}66`, borderRight: `1px solid ${T.border1}`, minHeight: 76, background: dropping ? `${prod.primary}22` : t === thisWeek ? prod.subtle : "transparent" }}
                        />
                      );
                    })}
                    {row.cards.map((c) => (
                      <div key={c.item.key} {...prioDropProps(c.item, row.id)} style={{ gridRow: row.gridRow + row.rowOf[c.item.key], gridColumn: `${c.start + 2} / ${c.end + 3}`, padding: 8, minWidth: 0 }}>
                        <DeliveryCard
                          item={c.item} canDrag={ownsCard(c.item)} onResize={ownsCard(c.item) && !c.item.queue ? resizeDelivery : null} onBack={canBack(c.item) ? backToBacklog : null} onDragStart={setDragItem} onDragEnd={endDrag} onOpen={(it) => setOpenKey(it.key)}
                          canReorder={canWriteShared} onHandleDragStart={(e, it) => onHandleDragStart(e, it, row.id)} onHandleDragEnd={endPrioDrag}
                          indicator={prioOver && prioOver.key === c.item.key ? prioOver.position : null}
                        />
                      </div>
                    ))}
                    <div style={{ gridRow: span, gridColumn: board.weekTimes.length + 2, borderBottom: `1px dashed ${prod.primary}66`, borderLeft: `2px solid ${prod.primary}66`, minHeight: 76 }} />
                    {row.upcoming.map((e, ui) => (
                      <div key={e.key} {...prioDropProps(e, row.id)} style={{ gridRow: row.gridRow + ui, gridColumn: board.weekTimes.length + 2, padding: 8, minWidth: 0 }}>
                        <DeliveryCard
                          item={e} canDrag={ownsCard(e)} onResize={ownsCard(e) && !e.queue ? resizeDelivery : null} onBack={canBack(e) ? backToBacklog : null} onDragStart={setDragItem} onDragEnd={endDrag} onOpen={(it) => setOpenKey(it.key)}
                          canReorder={canWriteShared} onHandleDragStart={(ev, it) => onHandleDragStart(ev, it, row.id)} onHandleDragEnd={endPrioDrag}
                          indicator={prioOver && prioOver.key === e.key ? prioOver.position : null}
                        />
                      </div>
                    ))}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
          <Muted style={{ marginTop: 10 }}>{deliveryCountLabel(board.items)} em {product}. Cada card ocupa as semanas do início ao fim da entrega, como a barra do Gantt. Cards tracejados são previstos: ainda não concluídos. Arraste um card para outra semana para mover a barra no Gantt, mantendo a duração (o da fila entra no Gantt); clique para ver os detalhes e registrar decisões. Arraste a alça ⋮⋮ de um card, para cima ou para baixo dentro da feature, para mudar a prioridade. Use − e + no card para reduzir ou aumentar o tempo de desenvolvimento (semanas que ele ocupa, de 1 a 12).</Muted>
          {prioError && <p role="alert" style={{ marginTop: 6, fontSize: 12, color: "#e08585" }}>{prioError}</p>}
          {canWriteShared && prioKeys.length > 0 && (
            <button onClick={() => savePriority([])} style={{ marginTop: 6, border: "none", background: "none", padding: 0, fontSize: 12, color: "#5166e6", cursor: "pointer", fontFamily: "'Inter Tight', sans-serif" }}>
              Prioridade manual ativa neste produto. Voltar para a ordem de status
            </button>
          )}
        </>
      )}
      {openKey && delivered.find((e) => e.key === openKey) && (
        <EpicDrawer epic={delivered.find((e) => e.key === openKey)} onClose={() => setOpenKey(null)} canEdit={false} jiraConfigured={false} />
      )}
    </ScreenShell>
  );
}

/* =====================================================================
   BACKLOG — stories e spikes do STL Seller que ainda não estão em Entregas.
   Arraste um card para uma semana (ou escolha no seletor do card) e ele entra
   no Gantt e em Entregas; em Entregas, "Backlog" devolve o card para cá.
   ===================================================================== */

function BacklogScreen() {
  const { T, PRODUCT_STYLE } = useTheme();
  const { tasks, positions, updatePosition, filaProdutoOrder, filaUxOrder } = useData();
  const { ownsCard } = useAuth();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all"); // all | story | spike
  const [status, setStatus] = useState("all");
  const [dragKey, setDragKey] = useState(null);
  const [overTarget, setOverTarget] = useState(null);
  const [notice, setNotice] = useState(null);
  const [openKey, setOpenKey] = useState(null);
  const targets = useMemo(() => deliveryTargets(DELIVERY_AHEAD_WEEKS), []);
  const prod = PRODUCT_STYLE["STL Seller"] || PRODUCT_STYLE["Backoffice"];

  const items = useMemo(() => {
    const queued = new Set([...filaProdutoOrder, ...filaUxOrder]);
    const seen = new Set();
    return (tasks || [])
      .filter((t) => !seen.has(t.key) && seen.add(t.key))
      .filter((t) => isBacklogItem(t, positions[t.key], queued.has(t.key)))
      .sort(byStatusBackToFront);
  }, [tasks, positions, filaProdutoOrder, filaUxOrder]);

  const statuses = useMemo(() => [...new Set(items.map((e) => e.status).filter(Boolean))], [items]);
  const needle = search.trim().toLowerCase();
  const shown = items.filter((e) => (kind === "all" || (kind === "spike") === isSpike(e))
    && (status === "all" || e.status === status)
    && (!needle || `${e.key} ${e.summary || ""}`.toLowerCase().includes(needle)));
  const byKey = useMemo(() => Object.fromEntries(items.map((e) => [e.key, e])), [items]);

  const send = (item, target) => {
    if (!item) return;
    if (!ownsCard(item)) { setNotice({ error: true, text: "Sem permissão para mover este card." }); return; }
    const duration = (positions[item.key] && positions[item.key].durationWeeks) || 2;
    updatePosition(item.key, { roadmapLane: item.project, startWeek: startWeekFor(target.endWeek, duration), durationWeeks: duration });
    setNotice({ text: `${item.key} foi para Entregas: ${target.label.toLowerCase()}.` });
  };
  const endDrag = () => { setDragKey(null); setOverTarget(null); };

  const pill = { fontSize: 10.5, fontWeight: 600, borderRadius: 999, padding: "1px 8px", whiteSpace: "nowrap" };
  const field = { fontSize: 12, color: T.ink0, background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 8, padding: "6px 9px", fontFamily: "'Inter Tight', sans-serif" };

  return (
    <ScreenShell>
      <PageTitle title="Backlog" sub={`Stories e spikes do STL Seller em aberto que ainda não estão em Entregas. Arraste para uma semana, ou escolha no card, para jogar em Entregas. ${items.length} no backlog.`} />

      <div className="flex" style={{ gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {targets.map((t) => {
          const over = overTarget === t.id;
          return (
            <div
              key={t.id}
              onDragOver={(e) => { if (dragKey) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (overTarget !== t.id) setOverTarget(t.id); } }}
              onDragLeave={() => setOverTarget((c) => (c === t.id ? null : c))}
              onDrop={(e) => { e.preventDefault(); send(byKey[dragKey], t); endDrag(); }}
              style={{ flex: "1 1 120px", textAlign: "center", padding: "12px 8px", borderRadius: 10, border: `1px dashed ${prod.primary}${over ? "" : "88"}`, background: over ? `${prod.primary}22` : dragKey ? prod.subtle : "transparent", fontSize: 12, fontWeight: 600, color: T.ink0 }}
            >
              <PackageCheck size={13} style={{ verticalAlign: -2, marginRight: 5, color: prod.primary }} />
              {t.label}
              <div style={{ fontSize: 10.5, fontWeight: 400, color: T.ink2, marginTop: 2 }}>{t.id === "later" ? "Próximas entregas" : "Entregas"}</div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center" style={{ gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por chave ou título" aria-label="Buscar no backlog" style={{ ...field, minWidth: 220 }} />
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo" style={field}>
          <option value="all">Stories e spikes</option><option value="story">Só stories</option><option value="spike">Só spikes</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" style={field}>
          <option value="all">Todos os status</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span style={{ fontSize: 12, color: T.ink2 }}>{shown.length} {shown.length === 1 ? "item" : "itens"}</span>
      </div>
      {notice && <p role={notice.error ? "alert" : "status"} style={{ margin: "0 0 10px", fontSize: 12, color: notice.error ? "#e08585" : DONE_COLOR }}>{notice.text}</p>}

      {shown.length === 0 ? (
        <Muted>{items.length === 0 ? "Backlog vazio: toda story e spike em aberto do Seller já está em Entregas, numa fila ou concluída." : "Nada aqui com esse filtro."}</Muted>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {shown.map((e) => {
            const can = ownsCard(e);
            return (
              <div
                key={e.key} draggable={can} onClick={() => setOpenKey(e.key)}
                onDragStart={(ev) => { ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", e.key); setDragKey(e.key); }} onDragEnd={endDrag}
                title={can ? "Arraste para uma semana acima" : "Sem permissão para mover este card"}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 10, border: `1px solid ${T.border2}`, borderLeft: `3px solid ${prod.primary}`, background: T.bg1, cursor: can ? "grab" : "pointer", opacity: dragKey === e.key ? 0.5 : 1, fontFamily: "'Inter Tight', sans-serif" }}
              >
                <a href={jiraUrl(e.key)} target="_blank" rel="noopener noreferrer" onClick={(ev) => ev.stopPropagation()} style={{ fontSize: 11, fontWeight: 500, color: T.ink1, textDecoration: "none", whiteSpace: "nowrap" }}>{e.key}</a>
                <span style={{ ...pill, color: prod.text, background: prod.subtle }}>{isSpike(e) ? "Spike" : "Story"}</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: 500, color: T.ink0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.summary}</span>
                {e.status && <span title="Status no Jira" style={{ ...pill, color: T.ink1, background: T.bg2 }}>{e.status}</span>}
                <span style={{ fontSize: 11, color: T.ink2, minWidth: 80, textAlign: "right", whiteSpace: "nowrap" }}>{e.assignee ? shortName(e.assignee) : "Sem responsável"}</span>
                <select
                  value="" disabled={!can} aria-label={`Enviar ${e.key} para Entregas`} onClick={(ev) => ev.stopPropagation()}
                  onChange={(ev) => { const t = targets.find((x) => x.id === ev.target.value); if (t) send(e, t); }}
                  style={{ ...field, padding: "3px 6px", fontSize: 11.5, opacity: can ? 1 : 0.5 }}
                >
                  <option value="">Enviar para…</option>
                  {targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>
            );
          })}
        </div>
      )}
      {openKey && byKey[openKey] && <EpicDrawer epic={byKey[openKey]} onClose={() => setOpenKey(null)} canEdit={false} jiraConfigured={false} />}
    </ScreenShell>
  );
}

/* =====================================================================
   APP — casca com o menu Projetos / Tarefas / Análises + toggle de tema
   ===================================================================== */

function fmtSyncTime(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

const ROLE_LABEL = { super: "Superusuário", admin: "Admin", user: "Leitura" };

/* =====================================================================
   LOGIN — conta da plataforma Product Ops (mesmo cookie, mesmo JWT)
   ===================================================================== */

function LoginScreen() {
  const { T } = useTheme();
  const { login, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await login(email.trim(), password);
    setLoading(false);
  };

  const field = {
    width: "100%", borderRadius: 10, border: `1px solid ${T.border2}`, background: T.bg1,
    color: T.ink0, fontSize: 13.5, padding: "10px 12px", fontFamily: "'Inter Tight', sans-serif",
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg0, color: T.ink0, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "'Inter Tight', sans-serif" }}>
      <form onSubmit={onSubmit} style={{ width: "100%", maxWidth: 340, background: T.bg1, border: `1px solid ${T.border2}`, borderRadius: 16, padding: 28, boxShadow: T.cardShadow }}>
        <div className="flex items-center" style={{ gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, background: "#5166e6", display: "inline-block" }} />
          <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 18, color: T.ink0 }}>Fila Dev</h1>
        </div>
        <p style={{ marginTop: 6, fontSize: 12.5, color: T.ink1 }}>Entre com a sua conta da plataforma Product Ops.</p>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" required autoFocus disabled={loading} style={field} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha" required disabled={loading} style={field} />
        </div>

        <button
          type="submit" disabled={loading}
          style={{ marginTop: 16, width: "100%", borderRadius: 10, padding: "10px 12px", fontSize: 13, fontWeight: 600, border: "none", cursor: loading ? "wait" : "pointer", background: "#5166e6", color: "#fff", opacity: loading ? 0.65 : 1, fontFamily: "'Inter Tight', sans-serif" }}
        >
          {loading ? "Verificando…" : "Entrar"}
        </button>

        {error && (
          <p className="inline-flex items-center" style={{ marginTop: 12, gap: 6, fontSize: 12, color: "#e08585" }}>
            <Lock size={12} /> {error}
          </p>
        )}
      </form>
    </div>
  );
}

/** Nada do app monta sem sessão: a tela de login substitui a casca inteira, em
    vez de aparecer por cima dela com o board já carregado atrás. */
function AuthGate({ children }) {
  const { T } = useTheme();
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div style={{ minHeight: "100vh", background: T.bg0, color: T.ink2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12.5, fontFamily: "'Inter Tight', sans-serif" }}>
        Carregando…
      </div>
    );
  }
  if (status !== "authed") return <LoginScreen />;
  return children;
}

/* =====================================================================
   PLANEJAMENTO — Objetivos, Key Results, Oportunidades/Experimentos,
   Épicos e Produtos/Features.
     Objetivo → Key Result (métrica + épicos do Jira que o movem)
                          → Oportunidades → Experimentos (→ épico)
     Produto (Jira) → Features (→ épicos)
   Tudo vem de
   /api/planning (Redis). Produtos e épicos vêm da planilha/Jira.
   ===================================================================== */

const JIRA_BROWSE = "https://joaogonzalezstlflix.atlassian.net/browse/";
const ACCENT = "#5166e6";
const DONE_COLOR = "#00aa6c";
const LATE_COLOR = "#e5484d";
const SOON_COLOR = "#d98a00";
const EXPERIMENT_STATUSES = ["Ideia", "Rodando", "Analisando", "Concluído"];
const KR_STATUSES = ["Em andamento", "Planejado", "Não iniciado", "Em UX", "Pronta p/ dev", "Em dev", "Em rollout", "Pausado", "Concluído", "Done", "Cancelado"];

const isEpicDone = (e) => e.status === "Done" || e.stage === "Concluído";
/** Em aberto: nem concluído nem cancelado/arquivado (esses dois a planilha/Jira já escondem, mas o filtro não depende disso). */
const isEpicOpen = (e) => !isEpicDone(e) && !/^(cancelad[oa]|arquivad[oa]|canceled|cancelled|archived)$/i.test(String(e.status || "").trim());
/** Épico (da planilha ou criado aqui) x tarefa — o painel da fila mostra só esses dois. */
const isEpicItem = (e) => !!e && e.epic !== false && (e.epic === true || /^(epic|épico)$/i.test(e.type || ""));
const isTaskItem = (e) => !!e && /^(task|tarefa)$/i.test(e.type || "");
const isStoryItem = (e) => !!e && /^(story|hist[óo]ria)$/i.test(e.type || "");
const isBugItem = (e) => !!e && /^bug$/i.test(e.type || "");
/** Filtro de tipo da camada Projetos (épicos à parte: vêm da lista de épicos). */
const ISSUE_KIND_MATCH = { tasks: isTaskItem, stories: isStoryItem, bugs: isBugItem };
function epicBucket(e) {
  if (isEpicDone(e)) return "done";
  if (e.status === "Backlog" || e.stage === "Backlog" || e.status === "Produto") return "todo";
  return "doing";
}
const BUCKETS = [["todo", "a fazer"], ["doing", "em andamento"], ["done", "concluídos"]];
/** Issue = história, tarefa, bug… (o que não é épico). Mesmas três faixas do épico. */
function issueBucket(t) {
  if (t.stage === "Concluído" || t.status === "Done") return "done";
  if (!t.stage || ["Backlog", "Em produto", "Em design"].includes(t.stage)) return "todo";
  return "doing";
}
const ISSUE_BUCKETS = [["todo", "a fazer"], ["doing", "em andamento"], ["done", "concluídas"]];
/** Período do objetivo: as datas; objetivo antigo mostra o texto que tinha. */
const fmtPeriod = (o) => (o.startDate || o.endDate ? `${o.startDate ? fmtDay(o.startDate) : "…"} → ${o.endDate ? fmtDay(o.endDate) : "…"}` : o.period || "");

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
function daysUntil(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date();
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 86400000);
}
function fmtDay(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y.slice(2)}`;
}
const fmtNum = (v, unit) => (isNum(v) ? `${String(v).replace(".", ",")}${unit ? (unit === "%" ? "%" : ` ${unit}`) : ""}` : "—");
/** ICE = média de Impacto, Confiança e Facilidade (1–10); null se faltar nota. */
function iceScore(x) {
  return isNum(x.impact) && isNum(x.confidence) && isNum(x.ease) ? Math.round(((x.impact + x.confidence + x.ease) / 3) * 10) / 10 : null;
}
/** "late" = prazo passou sem concluir; "soon" = vence em até 7 dias. */
function dueState(item, doneStatus) {
  if (!item.dueDate || [].concat(doneStatus).includes(item.status)) return null;
  const d = daysUntil(item.dueDate);
  return d < 0 ? "late" : d <= 7 ? "soon" : null;
}

const PLANNING_LOAD = ["objectives", "keyResults", "opportunities", "solutions", "experiments", "features", "comments", "priorities"];

/** Espelha a regra do servidor: em Features e Key Results um épico fica num só. */
function releaseLocalEpics(kind, list, item) {
  if ((kind !== "features" && kind !== "keyResults") || !(item.epicKeys || []).length) return list;
  const mine = new Set(item.epicKeys);
  return list.map((o) => (o.id !== item.id && (o.epicKeys || []).some((k) => mine.has(k)) ? { ...o, epicKeys: o.epicKeys.filter((k) => !mine.has(k)) } : o));
}

const PlanningCtx = createContext(null);
function usePlanning() { return useContext(PlanningCtx); }

/** As camadas do Roadmap são Features (a parte do produto que o épico constrói).
    Mesma forma que o Roadmap usava com as iniciativas, para não reescrever o Gantt. */
function useRoadmapFeatures() {
  const { items, create, update, remove } = usePlanning();
  const features = items.features;
  const featureByEpicKey = useMemo(() => {
    const map = {};
    features.forEach((f) => (f.epicKeys || []).forEach((k) => { map[k] = f; }));
    return map;
  }, [features]);
  const createFeature = useCallback(async (name, product) => {
    const r = await create("features", { name, product, status: "Ativa" });
    return r.ok ? { ok: true, initiative: r.data } : r;
  }, [create]);
  const updateFeature = useCallback((id, patch) => update("features", id, patch), [update]);
  const deleteFeature = useCallback((id) => remove("features", id), [remove]);
  // O servidor tira o épico da feature anterior ao vincular na nova.
  const assignEpicToFeature = useCallback(async (epicKey, featureId) => {
    const current = featureByEpicKey[epicKey];
    if ((current ? current.id : null) === featureId) return { ok: true };
    if (!featureId) return current ? update("features", current.id, { epicKeys: current.epicKeys.filter((k) => k !== epicKey) }) : { ok: true };
    const target = features.find((f) => f.id === featureId);
    if (!target) return { ok: false, message: "Feature não encontrada" };
    return update("features", featureId, { epicKeys: [...(target.epicKeys || []), epicKey] });
  }, [features, featureByEpicKey, update]);
  return {
    initiatives: features, initiativeByEpicKey: featureByEpicKey,
    createInitiative: createFeature, updateInitiative: updateFeature, deleteInitiative: deleteFeature, assignEpicToInitiative: assignEpicToFeature,
  };
}

/** Vínculo card → Key Result, editável pelo Roadmap. A fonte é o próprio KR
    (`epicKeys`, que aceita épico e também tarefa/story/bug); o servidor tira a
    chave do KR anterior ao vincular no novo. */
function useEpicKrLink() {
  const { items, update } = usePlanning();
  const krs = items.keyResults;
  const krOfKey = useMemo(() => {
    const map = {};
    krs.forEach((kr) => (kr.epicKeys || []).forEach((k) => { map[k] = kr; }));
    return map;
  }, [krs]);
  const assignToKr = useCallback(async (key, krId) => {
    const current = krOfKey[key];
    if ((current ? current.id : null) === (krId || null)) return { ok: true };
    if (!krId) return update("keyResults", current.id, { epicKeys: current.epicKeys.filter((k) => k !== key) });
    const target = krs.find((k) => k.id === krId);
    if (!target) return { ok: false, message: "Key Result não encontrado" };
    return update("keyResults", krId, { epicKeys: [...(target.epicKeys || []), key] });
  }, [krs, krOfKey, update]);
  // Rascunho que vira épico no Jira troca de chave; o vínculo acompanha.
  const rekeyEpic = useCallback(async (oldKey, newKey) => {
    const current = krOfKey[oldKey];
    return current ? update("keyResults", current.id, { epicKeys: current.epicKeys.map((k) => (k === oldKey ? newKey : k)) }) : { ok: true };
  }, [krOfKey, update]);
  const unlinkEpic = useCallback((key) => assignToKr(key, null), [assignToKr]);
  return { krOfKey, assignToKr, rekeyEpic, unlinkEpic };
}

/** Comentários de decisão por card (planning, tipo "comments"). Escrever é de
    admin/super; apagar, só do autor ou do super (o servidor também confere). */
function useCardComments() {
  const { items, create, update, remove } = usePlanning();
  const { user, role, canCreateCard } = useAuth();
  const all = items.comments || [];
  const forCard = useCallback((key) => all.filter((c) => c.cardKey === key).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))), [all]);
  const add = useCallback((cardKey, text) => create("comments", { name: text, cardKey }), [create]);
  const canDelete = useCallback((c) => role === "super" || (!!user && c.createdBy === user.email), [role, user]);
  // A chave do card mudou (rascunho criado no Jira): os comentários vão junto.
  const moveComments = useCallback((oldKey, newKey) => Promise.all(all.filter((c) => c.cardKey === oldKey).map((c) => update("comments", c.id, { cardKey: newKey }))), [all, update]);
  return { forCard, add, remove, canWrite: !!canCreateCard, canDelete, moveComments };
}

/** Produtos = projetos que aparecem nos épicos do Jira. Os conhecidos primeiro,
    na ordem de sempre; um projeto novo no Jira entra sozinho, no fim. */
function useProducts() {
  const { epics, tasks } = useData();
  return useMemo(() => {
    const seen = new Set([...epics, ...(tasks || [])].map((e) => e.project).filter(Boolean));
    return [...PRODUCTS.filter((p) => seen.has(p)), ...[...seen].filter((p) => !PRODUCTS.includes(p)).sort()];
  }, [epics, tasks]);
}

function PlanningProvider({ children }) {
  const { canCreateCard } = useAuth();
  const [items, setItems] = useState(() => Object.fromEntries(PLANNING_LOAD.map((k) => [k, []])));
  const [status, setStatus] = useState("loading"); // loading | idle | error
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setStatus("loading");
    try {
      const lists = await Promise.all(PLANNING_LOAD.map(async (kind) => {
        const res = await fetch(`/api/planning?kind=${kind}`, { credentials: "same-origin" });
        const data = await res.json().catch(() => []);
        if (!res.ok) throw new Error((data && data.message) || `HTTP ${res.status}`);
        return Array.isArray(data) ? data : [];
      }));
      setItems(Object.fromEntries(PLANNING_LOAD.map((kind, i) => [kind, lists[i]])));
      setStatus("idle");
      setError(null);
    } catch (e) {
      setStatus("error");
      setError(e.message);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const send = useCallback(async (method, url, body) => {
    try {
      const res = await fetch(url, {
        method, credentials: "same-origin",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      return res.ok ? { ok: true, data } : { ok: false, message: data.message || `Erro ${res.status}` };
    } catch (e) {
      return { ok: false, message: "Sem conexão com o servidor" };
    }
  }, []);

  const create = useCallback(async (kind, fields) => {
    if (!canCreateCard) return { ok: false };
    const r = await send("POST", "/api/planning", { kind, ...fields });
    if (r.ok) setItems((p) => ({ ...p, [kind]: [...releaseLocalEpics(kind, p[kind], r.data), r.data] }));
    return r;
  }, [canCreateCard, send]);

  const update = useCallback(async (kind, id, patch) => {
    if (!canCreateCard) return { ok: false };
    const r = await send("PATCH", "/api/planning", { kind, id, ...patch });
    if (r.ok) setItems((p) => ({ ...p, [kind]: releaseLocalEpics(kind, p[kind], r.data).map((i) => (i.id === id ? r.data : i)) }));
    return r;
  }, [canCreateCard, send]);

  const remove = useCallback(async (kind, id) => {
    if (!canCreateCard) return { ok: false };
    const r = await send("DELETE", `/api/planning?kind=${kind}&id=${encodeURIComponent(id)}`);
    if (r.ok) setItems((p) => ({ ...p, [kind]: p[kind].filter((i) => i.id !== id) }));
    return r;
  }, [canCreateCard, send]);

  // Reordenar (objetivos e KRs): põe o item antes/depois de outro; o servidor devolve a ordem nova.
  const move = useCallback(async (kind, id, relativeTo, position) => {
    if (!canCreateCard) return { ok: false };
    const r = await send("PATCH", "/api/planning", { kind, id, move: { relativeTo, position } });
    if (r.ok) setItems((p) => ({ ...p, [kind]: applyOrder(p[kind], r.data.order) }));
    return r;
  }, [canCreateCard, send]);

  const value = useMemo(
    () => ({ items, status, error, reload, create, update, remove, move }),
    [items, status, error, reload, create, update, remove, move]
  );
  return <PlanningCtx.Provider value={value}>{children}</PlanningCtx.Provider>;
}

/** Índices usados por todas as telas: quem pertence a quem. */
function usePlanIndex() {
  const { epics, tasks } = useData();
  const { items } = usePlanning();
  return useMemo(() => {
    const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
    const epicByKey = Object.fromEntries(epics.map((e) => [e.key, e]));
    const epicsOf = (keys) => (keys || []).map((k) => epicByKey[k]).filter(Boolean);
    const krByEpic = {};
    items.keyResults.forEach((kr) => (kr.epicKeys || []).forEach((k) => { krByEpic[k] = kr; }));
    const featuresByEpic = {};
    items.features.forEach((f) => (f.epicKeys || []).forEach((k) => { (featuresByEpic[k] = featuresByEpic[k] || []).push(f); }));
    const productsOfKr = (kr) => [...new Set([kr.product, ...epicsOf(kr.epicKeys).map((e) => e.project)].filter(Boolean))];
    const issuesByEpic = {};
    (tasks || []).forEach((t) => { if (t.parent) (issuesByEpic[t.parent] = issuesByEpic[t.parent] || []).push(t); });
    const issuesOf = (keys) => (keys || []).flatMap((k) => issuesByEpic[k] || []);
    return {
      epicByKey, epicsOf, krByEpic, featuresByEpic, productsOfKr, issuesByEpic, issuesOf,
      objectiveById: byId(items.objectives), krById: byId(items.keyResults), oppById: byId(items.opportunities),
      krsOfObjective: (id) => items.keyResults.filter((k) => k.objectiveId === id),
      oppsOfKr: (id) => items.opportunities.filter((o) => o.keyResultId === id),
      experimentsOfOpp: (id) => items.experiments.filter((x) => x.opportunityId === id),
      solutionsOfOpp: (id) => items.solutions.filter((x) => x.opportunityId === id),
      experimentsOfSolution: (id) => items.experiments.filter((x) => x.solutionId === id),
      // experimentos pendurados direto na oportunidade (sem solução, ou com uma que sumiu)
      looseExperimentsOfOpp: (id) => items.experiments.filter((x) => x.opportunityId === id && !items.solutions.some((s) => s.id === x.solutionId)),
    };
  }, [epics, tasks, items]);
}

/* ---- peças visuais ---- */

const fieldStyle = (T) => ({ borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink0, fontSize: 12.5, padding: "6px 8px", fontFamily: "'Inter Tight', sans-serif" });
const ellipsis = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
const btnStyle = (T, primary) => ({
  display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 500, whiteSpace: "nowrap",
  border: primary ? `1px solid ${ACCENT}` : `1px solid ${T.border2}`, background: primary ? ACCENT : T.bg1, color: primary ? "#fff" : T.ink0,
  cursor: "pointer", fontFamily: "'Inter Tight', sans-serif",
});
const linkBtn = { border: "none", background: "transparent", color: ACCENT, cursor: "pointer", fontSize: 12, fontWeight: 500, padding: 0, fontFamily: "'Inter Tight', sans-serif", whiteSpace: "nowrap" };
const cardStyle = (T) => ({ border: `1px solid ${T.border2}`, borderRadius: 10, padding: 14, background: T.bg0, boxShadow: T.cardShadow });

function PageTitle({ title, sub, children }) {
  const { T } = useTheme();
  return (
    <div className="flex items-center justify-between" style={{ marginBottom: 18, gap: 12, flexWrap: "wrap" }}>
      <div>
        <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 18, color: T.ink0, margin: 0 }}>{title}</h1>
        {sub && <p style={{ fontSize: 12, color: T.ink2, margin: "2px 0 0" }}>{sub}</p>}
      </div>
      {children && <div className="flex items-center" style={{ gap: 6, flexWrap: "wrap" }}>{children}</div>}
    </div>
  );
}

function SectionTitleRow({ title, children }) {
  const { T } = useTheme();
  return (
    <div className="flex items-center justify-between" style={{ margin: "0 0 10px", gap: 8 }}>
      <h2 style={{ fontSize: 13, fontWeight: 600, color: T.ink0, margin: 0 }}>{title}</h2>
      {children}
    </div>
  );
}

function Muted({ children, style }) {
  const { T } = useTheme();
  return <p style={{ fontSize: 12, color: T.ink2, margin: 0, ...style }}>{children}</p>;
}

function ProgressTrack({ pct, color = DONE_COLOR }) {
  const { T } = useTheme();
  return (
    <div style={{ flex: 1, minWidth: 60, height: 6, borderRadius: 999, background: T.bg2, overflow: "hidden" }}>
      <div style={{ width: `${pct || 0}%`, height: "100%", background: color }} />
    </div>
  );
}

function KrProgress({ kr }) {
  const { T } = useTheme();
  const pct = krProgress(kr);
  return (
    <div className="flex items-center" style={{ gap: 8, minWidth: 0 }}>
      <ProgressTrack pct={pct} color={pct === 100 ? DONE_COLOR : ACCENT} />
      <span style={{ fontSize: 11.5, color: T.ink1, whiteSpace: "nowrap" }}>
        {fmtNum(kr.current, kr.unit)} <span style={{ color: T.ink2 }}>/ {fmtNum(kr.target, kr.unit)}</span>{pct !== null ? ` · ${pct}%` : ""}
      </span>
    </div>
  );
}

function EpicBuckets({ epics }) {
  const { T } = useTheme();
  const counts = { todo: 0, doing: 0, done: 0 };
  epics.forEach((e) => { counts[epicBucket(e)] += 1; });
  if (!epics.length) return <span style={{ fontSize: 11.5, color: T.ink2 }}>sem épicos</span>;
  const colors = { todo: T.borderStrong, doing: ACCENT, done: DONE_COLOR };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <div style={{ display: "flex", height: 6, borderRadius: 999, overflow: "hidden", background: T.bg2 }}>
        {BUCKETS.map(([k]) => (counts[k] ? <div key={k} style={{ width: `${(counts[k] / epics.length) * 100}%`, background: colors[k] }} /> : null))}
      </div>
      <span style={{ fontSize: 11, color: T.ink1, lineHeight: 1.35 }}>{BUCKETS.map(([k, l]) => `${counts[k]} ${l}`).join(" · ")}</span>
    </div>
  );
}

function IssueBuckets({ issues }) {
  const { T } = useTheme();
  const counts = { todo: 0, doing: 0, done: 0 };
  issues.forEach((t) => { counts[issueBucket(t)] += 1; });
  if (!issues.length) return <span style={{ fontSize: 11.5, color: T.ink2 }}>sem issues</span>;
  const colors = { todo: T.borderStrong, doing: ACCENT, done: DONE_COLOR };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }} title={ISSUE_BUCKETS.map(([k, l]) => `${counts[k]} ${l}`).join(" · ")}>
      <div style={{ display: "flex", height: 6, borderRadius: 999, overflow: "hidden", background: T.bg2 }}>
        {ISSUE_BUCKETS.map(([k]) => (counts[k] ? <div key={k} style={{ width: `${(counts[k] / issues.length) * 100}%`, background: colors[k] }} /> : null))}
      </div>
      <span style={{ fontSize: 11, color: T.ink1, lineHeight: 1.35 }}>{counts.done}/{issues.length} issues concluídas · {counts.doing} em andamento</span>
    </div>
  );
}

/** Painel das issues de um conjunto de épicos: status, tipo, quem está com o
    que está aberto e em que etapa. Fechado por padrão. */
function IssueAnalysis({ issues }) {
  const { T } = useTheme();
  if (!issues.length) return null;
  const count = (list, f) => {
    const m = {};
    list.forEach((t) => { const k = f(t) || "—"; m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };
  const open = issues.filter((t) => issueBucket(t) !== "done");
  const bugsOpen = open.filter((t) => /bug|incidente/i.test(t.type || "")).length;
  const block = (title, rows) => (
    <div style={{ minWidth: 150, flex: 1 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: T.ink2, marginBottom: 4 }}>{title}</div>
      {rows.length === 0 && <Muted>—</Muted>}
      {rows.slice(0, 6).map(([k, v]) => (
        <div key={k} className="flex items-center justify-between" style={{ fontSize: 12, color: T.ink1, gap: 8 }}>
          <span style={ellipsis}>{k}</span><span style={{ color: T.ink0, fontWeight: 500 }}>{v}</span>
        </div>
      ))}
    </div>
  );
  return (
    <details style={{ marginTop: 10 }}>
      <summary style={{ cursor: "pointer", fontSize: 12, fontWeight: 500, color: ACCENT }}>Análise das issues ({issues.length}){bugsOpen ? ` · ${bugsOpen} ${bugsOpen === 1 ? "bug aberto" : "bugs abertos"}` : ""}</summary>
      <div className="flex flex-wrap" style={{ gap: 16, marginTop: 8, padding: 10, borderRadius: 8, background: T.bg1 }}>
        {block("Por status", ISSUE_BUCKETS.map(([k, l]) => [l, issues.filter((t) => issueBucket(t) === k).length]))}
        {block("Por tipo", count(issues, (t) => t.type))}
        {block("Em aberto, por pessoa", count(open, (t) => (t.assignee ? shortName(t.assignee) : "sem responsável")))}
        {block("Em aberto, por etapa", count(open, (t) => t.stage || t.status))}
      </div>
    </details>
  );
}

function LinkChips({ links }) {
  const { T } = useTheme();
  if (!links || !links.length) return null;
  return (
    <span className="flex flex-wrap" style={{ gap: 6 }}>
      {links.map((l) => (
        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} title={l.url}
          style={{ display: "inline-flex", alignItems: "center", gap: 4, maxWidth: 220, fontSize: 11.5, color: ACCENT, textDecoration: "none", border: `1px solid ${T.border2}`, borderRadius: 999, padding: "2px 8px", background: T.bg0 }}>
          <ExternalLink size={11} style={{ flexShrink: 0 }} /><span style={ellipsis}>{l.label}</span>
        </a>
      ))}
    </span>
  );
}

function StatusBadge({ children, tone }) {
  const { T } = useTheme();
  const tones = {
    done: ["rgba(0,170,108,0.14)", DONE_COLOR], active: ["rgba(81,102,230,0.12)", ACCENT],
    late: ["rgba(229,72,77,0.14)", LATE_COLOR], soon: ["rgba(217,138,0,0.14)", SOON_COLOR],
  };
  const [bg, color] = tones[tone] || [T.bg2, T.ink1];
  return <Badge bg={bg} color={color}>{children}</Badge>;
}
const statusTone = (s) => (["Concluído", "Concluída", "Validada", "Validado", "Done"].includes(s) ? "done" : ["Em andamento", "Rodando", "Explorando", "Analisando", "Em teste", "Priorizada", "Em UX", "Pronta p/ dev", "Em dev", "Em rollout"].includes(s) ? "active" : null);

function EpicStatus({ epic }) {
  return <StatusBadge tone={isEpicDone(epic) ? "done" : epicBucket(epic) === "doing" ? "active" : null}>{epic.status || "—"}</StatusBadge>;
}

function EpicLine({ epic, showAssignee }) {
  const { T } = useTheme();
  return (
    <div className="flex items-center" style={{ gap: 8, fontSize: 12, color: T.ink1, minWidth: 0, flex: 1 }}>
      <a href={`${JIRA_BROWSE}${epic.key}`} target="_blank" rel="noreferrer" onClick={(ev) => ev.stopPropagation()} title="Abrir no Jira" style={{ color: ACCENT, textDecoration: "none", fontWeight: 500, flexShrink: 0 }}>{epic.key}</a>
      <span style={{ ...ellipsis, flex: 1 }} title={epic.summary}>{epic.summary}</span>
      {showAssignee && epic.assignee && <span style={{ fontSize: 11, color: T.ink2, whiteSpace: "nowrap" }}>{shortName(epic.assignee)}</span>}
      <EpicStatus epic={epic} />
    </div>
  );
}

function DueBadge({ item, doneStatus }) {
  const { T } = useTheme();
  if (!item.dueDate) return null;
  const s = dueState(item, doneStatus);
  if (!s) return <span style={{ fontSize: 11, color: T.ink2, whiteSpace: "nowrap" }}>até {fmtDay(item.dueDate)}</span>;
  return <StatusBadge tone={s}>{s === "late" ? `atrasado · ${fmtDay(item.dueDate)}` : `vence ${fmtDay(item.dueDate)}`}</StatusBadge>;
}

/** Segunda-feira da semana (AAAA-MM-DD, horário local) — mesma regra do servidor. */
function mondayISO(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const fmtWeekISO = (iso) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

/** Pede check-in quando o item está ativo e a semana atual ainda não tem um. */
function needsCheckin(item, activeStatuses) {
  if (!activeStatuses.includes(item.status)) return false;
  const list = item.checkins || [];
  return !list.length || list[list.length - 1].week < mondayISO();
}

function CheckinBadge({ item, activeStatuses }) {
  if (!needsCheckin(item, activeStatuses)) return null;
  return <StatusBadge tone="soon">check-in da semana pendente</StatusBadge>;
}

function WeeklySpark({ checkins, target }) {
  const data = (checkins || []).slice(-12);
  if (data.length < 2) return null;
  return (
    <div style={{ width: 90, height: 26, flexShrink: 0 }} title={data.map((c) => `${fmtWeekISO(c.week)}: ${c.value}`).join(" · ")}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 3, right: 2, bottom: 3, left: 2 }}>
          <YAxis hide domain={["dataMin", isNum(target) ? Math.max(target, ...data.map((d) => d.value)) : "dataMax"]} />
          <Line type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={1.8} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function CheckinsInput({ value, onChange, disabled, unit, target, baseline }) {
  const { T } = useTheme();
  const list = value || [];
  const [week, setWeek] = useState(mondayISO());
  const [val, setVal] = useState("");
  const [note, setNote] = useState("");
  const st = { ...fieldStyle(T), boxSizing: "border-box" };
  const add = () => {
    const n = Number(String(val).replace(",", "."));
    if (val === "" || !Number.isFinite(n) || !week) return;
    const w = mondayISO(new Date(`${week}T00:00:00`));
    onChange([...list.filter((c) => c.week !== w), { week: w, value: n, note: note.trim() }].sort((a, b) => a.week.localeCompare(b.week)));
    setVal("");
    setNote("");
  };
  const data = list.map((c) => ({ ...c, label: fmtWeekISO(c.week) }));
  // Eixo cobre início e meta, para a linha da meta sempre aparecer.
  const ys = [...list.map((c) => c.value), ...[baseline, target].filter(isNum)];
  const pad = ys.length ? (Math.max(...ys) - Math.min(...ys)) * 0.08 || 1 : 1;
  const domain = ys.length ? [Math.floor((Math.min(...ys) - pad) * 10) / 10, Math.ceil((Math.max(...ys) + pad) * 10) / 10] : ["auto", "auto"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {data.length > 0 && (
        <div style={{ height: 150, border: `1px solid ${T.border2}`, borderRadius: 8, padding: "8px 4px 0" }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 6, right: 12, bottom: 0, left: -18 }}>
              <CartesianGrid stroke={T.border2} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: T.ink2 }} stroke={T.border2} />
              <YAxis tick={{ fontSize: 10, fill: T.ink2 }} stroke={T.border2} domain={domain} allowDataOverflow />
              <Tooltip formatter={(v) => fmtNum(v, unit)} labelFormatter={(l) => `Semana de ${l}`} contentStyle={{ fontSize: 12, background: T.bg0, border: `1px solid ${T.border2}`, borderRadius: 8 }} />
              {isNum(target) && <ReferenceLine y={target} stroke={DONE_COLOR} strokeDasharray="4 3" label={{ value: "meta", fontSize: 10, fill: DONE_COLOR, position: "insideTopRight" }} />}
              {isNum(baseline) && <ReferenceLine y={baseline} stroke={T.borderStrong} strokeDasharray="2 3" />}
              <Line type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {[...list].reverse().map((c, i, arr) => {
          const prev = arr[i + 1];
          const delta = prev ? c.value - prev.value : null;
          return (
            <div key={c.week} className="flex items-center" style={{ gap: 8, fontSize: 12, color: T.ink1 }}>
              <span style={{ width: 74, color: T.ink2, flexShrink: 0 }}>sem. {fmtWeekISO(c.week)}</span>
              <span style={{ width: 70, color: T.ink0, fontWeight: 500, flexShrink: 0 }}>{fmtNum(c.value, unit)}</span>
              <span style={{ width: 48, flexShrink: 0, fontSize: 11, color: delta > 0 ? DONE_COLOR : delta < 0 ? LATE_COLOR : T.ink2 }}>
                {delta === null ? "" : `${delta > 0 ? "+" : ""}${String(Math.round(delta * 100) / 100).replace(".", ",")}`}
              </span>
              <span style={{ ...ellipsis, flex: 1 }} title={c.note}>{c.note}</span>
              {!disabled && <button onClick={() => onChange(list.filter((x) => x.week !== c.week))} style={{ ...linkBtn, color: T.ink2, fontSize: 11 }}>remover</button>}
            </div>
          );
        })}
        {list.length === 0 && <Muted>Nenhum check-in ainda.</Muted>}
      </div>
      {!disabled && (
        <div className="flex items-center" style={{ gap: 6 }}>
          <input type="date" value={week} onChange={(e) => setWeek(e.target.value)} title="Qualquer dia da semana; conta a semana inteira" style={{ ...st, width: 130 }} />
          <input type="number" step="any" value={val} placeholder="Valor" onChange={(e) => setVal(e.target.value)} style={{ ...st, width: 80 }} />
          <input value={note} placeholder="Nota (opcional)" onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} style={{ ...st, flex: 1, minWidth: 0 }} />
          <button onClick={add} style={btnStyle(T)}>Registrar</button>
        </div>
      )}
    </div>
  );
}

function ProductBadges({ products }) {
  const { T, PRODUCT_STYLE } = useTheme();
  if (!products.length) return <span style={{ fontSize: 11.5, color: T.ink2 }}>—</span>;
  return (
    <span className="flex flex-wrap" style={{ gap: 4 }}>
      {products.map((p) => { const s = PRODUCT_STYLE[p]; return <Badge key={p} bg={s ? s.subtle : T.bg2} color={s ? s.text : T.ink1}>{p}</Badge>; })}
    </span>
  );
}

function PlanningLoadError() {
  const { T } = useTheme();
  const { error } = usePlanning();
  return <div style={{ padding: 24, fontSize: 13, color: T.ink1 }}>Não foi possível carregar o planejamento{error ? `: ${error}` : ""}.</div>;
}

/* ---- painel lateral de edição (um formulário por tipo) ---- */

const toNum = (v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(",", ".")));
const optionsOf = (list) => list.map((x) => ({ value: x.id, label: x.name }));
const statusOptions = (list) => list.map((s) => ({ value: s, label: s || "—" }));

const FORMS = {
  objectives: {
    title: "Objetivo",
    fields: [
      { key: "name", label: "Objetivo", placeholder: "Ex.: Engajamento na Flix" },
      { key: "goal", label: "Meta", placeholder: "Ex.: Aumentar o engajamento em 20% até dezembro" },
      { key: "product", label: "Produto", type: "select", required: true, half: true, options: (c) => [COMPANY_PRODUCT, ...c.products].map((p) => ({ value: p, label: p })) },
      { key: "status", label: "Status", type: "select", half: true, options: () => statusOptions(["Em andamento", "Concluído", "Cancelado"]) },
      { key: "startDate", label: "Início do período", type: "date", half: true },
      { key: "endDate", label: "Fim do período", type: "date", half: true },
      { key: "description", label: "Descrição", type: "textarea" },
    ],
  },
  keyResults: {
    title: "Key Result",
    fields: [
      { key: "name", label: "Key Result", placeholder: "Ex.: Reduzir o cancelamento mensal" },
      {
        key: "objectiveId", label: "Objetivo", type: "select", required: true, options: (c) => optionsOf(c.objectives),
        // o produto do objetivo vira o padrão do KR
        derive: (c, v, d) => { const o = c.objectives.find((x) => x.id === v); return o && !d.product ? { product: o.product || "" } : {}; },
      },
      { key: "owner", label: "Responsável", type: "select", half: true, options: (c, d) => [{ value: "", label: "—" }, ...[...new Set([...(d.owner ? [d.owner] : []), ...c.people])].sort().map((n) => ({ value: n, label: n }))] },
      { key: "product", label: "Produto", type: "select", half: true, options: (c, d) => [{ value: "", label: "—" }, ...[...new Set([COMPANY_PRODUCT, ...(d.product ? [d.product] : []), ...c.products])].map((x) => ({ value: x, label: x }))] },
      { key: "status", label: "Status", type: "select", half: true, options: () => statusOptions(KR_STATUSES) },
      { key: "quarter", label: "Quarter", type: "quarter", half: true },
      { key: "baseline", label: "Início", type: "number", third: true },
      { key: "current", label: "Atual", type: "number", third: true },
      { key: "target", label: "Meta", type: "number", third: true },
      { key: "unit", label: "Unidade", type: "unit", half: true },
      { key: "dueDate", label: "Prazo", type: "date", half: true },
      { key: "description", label: "Descrição / como medir", type: "textarea" },
      { key: "links", label: "Links (estudos, dashboards)", type: "links" },
      { key: "epicKeys", label: "Épicos do Jira que movem este KR", type: "epics", pool: (c) => c.epics.filter(isEpicOpen) },
      { key: "checkins", label: "Acompanhamento semanal", type: "checkins", mirror: "current" },
    ],
  },
  opportunities: {
    title: "Oportunidade",
    fields: [
      { key: "name", label: "Oportunidade", placeholder: "Dor ou desejo do usuário" },
      { key: "keyResultId", label: "Outcome (Key Result)", type: "select", required: true, options: (c) => optionsOf(c.keyResults) },
      { key: "track", label: "Área", type: "select", options: () => [{ value: "", label: "— (sem área)" }, ...OPP_TRACKS.map((t) => ({ value: t, label: t }))] },
      { key: "parentId", label: "Dentro de", type: "select", options: (c, d) => [{ value: "", label: "— (direto no KR)" }, ...c.opportunities.filter((o) => o.id !== d.id && o.keyResultId === d.keyResultId).map((o) => ({ value: o.id, label: o.name }))] },
      { key: "status", label: "Status", type: "select", options: () => statusOptions(["Aberta", "Explorando", "Validada", "Descartada"]) },
      { key: "description", label: "Evidência", type: "textarea", placeholder: "Dados, entrevistas, tickets que mostram a dor" },
      { key: "links", label: "Links (estudos, dashboards)", type: "links" },
    ],
  },
  solutions: {
    title: "Solução",
    fields: [
      { key: "name", label: "Solução", placeholder: "Como a necessidade pode ser satisfeita" },
      { key: "opportunityId", label: "Oportunidade", type: "select", required: true, options: (c) => optionsOf(c.opportunities) },
      { key: "status", label: "Status", type: "select", options: () => statusOptions(["Ideia", "Priorizada", "Em teste", "Validada", "Descartada"]) },
      { key: "description", label: "Como funciona", type: "textarea" },
      { key: "epicKey", label: "Épico no Jira", type: "epic" },
    ],
  },
  experiments: {
    title: "Experimento",
    fields: [
      { key: "name", label: "Experimento", placeholder: "Ex.: Onboarding com 3 STLs sugeridos" },
      { key: "opportunityId", label: "Oportunidade", type: "select", required: true, reset: ["solutionId"], options: (c) => optionsOf(c.opportunities) },
      { key: "solutionId", label: "Solução que ele valida (opcional)", type: "select", options: (c, d) => [{ value: "", label: "Nenhuma" }, ...c.solutions.filter((x) => x.opportunityId === d.opportunityId).map((x) => ({ value: x.id, label: x.name }))] },
      { key: "hypothesis", label: "Hipótese", type: "textarea", placeholder: "Se fizermos X, a métrica Y muda Z, porque…" },
      { key: "metric", label: "Métrica", placeholder: "Ex.: ativação D7", half: true },
      { key: "unit", label: "Unidade", placeholder: "%", half: true },
      { key: "baseline", label: "Antes", type: "number", third: true },
      { key: "target", label: "Meta", type: "number", third: true },
      { key: "result", label: "Resultado", type: "number", third: true },
      { key: "impact", label: "Impacto", type: "score", third: true },
      { key: "confidence", label: "Confiança", type: "score", third: true },
      { key: "ease", label: "Facilidade", type: "score", third: true },
      { key: "startDate", label: "Início", type: "date", half: true },
      { key: "dueDate", label: "Prazo", type: "date", half: true },
      { key: "status", label: "Status", type: "select", half: true, options: () => statusOptions(EXPERIMENT_STATUSES) },
      { key: "outcome", label: "Conclusão", type: "select", half: true, options: () => statusOptions(["", "Validado", "Invalidado", "Inconclusivo"]) },
      { key: "epicKey", label: "Épico no Jira", type: "epic" },
      { key: "checkins", label: "Acompanhamento semanal da métrica", type: "checkins", mirror: "result" },
    ],
  },
  features: {
    title: "Feature",
    fields: [
      { key: "name", label: "Feature", placeholder: "Ex.: Calculadora" },
      { key: "product", label: "Produto", type: "select", required: true, half: true, options: (c) => c.products.map((p) => ({ value: p, label: p })) },
      { key: "status", label: "Status", type: "select", half: true, options: () => statusOptions(["Ativa", "Em construção", "Descontinuada"]) },
      { key: "description", label: "Descrição", type: "textarea" },
      { key: "epicKeys", label: "Épicos do Jira", type: "epics", pool: (c, d) => c.epics.filter((e) => e.project === d.product) },
    ],
  },
};

function SideDrawer({ title, onClose, children }) {
  const { T } = useTheme();
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex", justifyContent: "flex-end", background: "rgba(0,0,0,0.45)" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ height: "100%", width: 460, maxWidth: "100%", overflowY: "auto", borderLeft: `1px solid ${T.border2}`, background: T.bg0, padding: 20, boxSizing: "border-box" }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 700, fontSize: 16, color: T.ink0, margin: 0 }}>{title}</h2>
          <button onClick={onClose} title="Fechar" style={{ display: "flex", border: "none", background: "transparent", color: T.ink1, cursor: "pointer" }}><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const foldText = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const EPIC_PICKER_LIMIT = 40;

/** Busca de épico por chave, nome ou produto; escolher adiciona e limpa a busca. */
function EpicPicker({ pool, onPick, style }) {
  const { T } = useTheme();
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const terms = foldText(q).split(/\s+/).filter(Boolean);
  const matches = terms.length ? pool.filter((e) => { const hay = foldText(`${e.key} ${e.summary} ${e.project || ""}`); return terms.every((t) => hay.includes(t)); }) : pool;
  const shown = matches.slice(0, EPIC_PICKER_LIMIT);
  const open = focused || terms.length > 0;
  const pick = (e) => { onPick(e.key); setQ(""); };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <input
        value={q} placeholder="Buscar épico por chave ou nome…" onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onKeyDown={(e) => { if (e.key === "Enter" && shown[0]) { e.preventDefault(); pick(shown[0]); } if (e.key === "Escape") { setQ(""); e.currentTarget.blur(); } }}
        style={style}
      />
      {open && (
        <div style={{ maxHeight: 220, overflowY: "auto", border: `1px solid ${T.border2}`, borderRadius: 8, background: T.bg0 }}>
          {shown.length === 0 && <div style={{ padding: "8px 10px", fontSize: 12, color: T.ink2 }}>{pool.length ? "Nenhum épico em aberto com essa busca." : "Não há épicos em aberto para vincular."}</div>}
          {shown.map((e) => (
            <button key={e.key} type="button" onMouseDown={(ev) => ev.preventDefault()} onClick={() => pick(e)}
              style={{ display: "flex", alignItems: "baseline", gap: 8, width: "100%", textAlign: "left", padding: "6px 10px", border: "none", background: "transparent", cursor: "pointer", fontSize: 12, color: T.ink0, fontFamily: "'Inter Tight', sans-serif" }}>
              <span style={{ fontWeight: 600, flexShrink: 0 }}>{e.key}</span>
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.summary}</span>
              {e.status && <span style={{ fontSize: 10.5, color: T.ink2, flexShrink: 0 }}>{e.status}</span>}
            </button>
          ))}
          {matches.length > shown.length && <div style={{ padding: "6px 10px", fontSize: 11, color: T.ink2 }}>+{matches.length - shown.length} épicos — refine a busca.</div>}
        </div>
      )}
    </div>
  );
}

/** Unidades mais usadas nos Key Results; qualquer outra entra por "Outro…". */
const UNIT_OPTIONS = ["%", "R$", "R$ mi", "usuários", "assinantes", "downloads", "pedidos", "horas", "dias"];
const OTHER_UNIT = "__outro__";

/** Lista de unidades com "Outro…": o valor guardado continua sendo só o texto da unidade. */
function UnitInput({ value, onChange, disabled, style }) {
  const [other, setOther] = useState(() => !!value && !UNIT_OPTIONS.includes(value));
  const onPick = (v) => {
    if (v === OTHER_UNIT) { setOther(true); if (UNIT_OPTIONS.includes(value)) onChange(""); return; }
    setOther(false);
    onChange(v);
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <select value={other ? OTHER_UNIT : value || ""} disabled={disabled} onChange={(e) => onPick(e.target.value)} style={style}>
        <option value="">—</option>
        {UNIT_OPTIONS.map((u) => <option key={u} value={u}>{u}</option>)}
        <option value={OTHER_UNIT}>Outro…</option>
      </select>
      {other && <input value={value || ""} disabled={disabled} placeholder="Qual unidade?" autoFocus={!value} onChange={(e) => onChange(e.target.value)} style={style} />}
    </div>
  );
}

function FormInput({ field: f, value, onChange, ctx, draft, disabled }) {
  const { T } = useTheme();
  const st = { ...fieldStyle(T), width: "100%", boxSizing: "border-box" };
  if (f.type === "textarea") {
    return <textarea rows={3} value={value || ""} placeholder={f.placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} style={{ ...st, resize: "vertical", lineHeight: 1.45 }} />;
  }
  if (f.type === "select") {
    return (
      <select value={value ?? ""} disabled={disabled} onChange={(e) => onChange(e.target.value)} style={st}>
        {f.required && !value && <option value="">Escolha…</option>}
        {f.options(ctx, draft).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  if (f.type === "unit") {
    return <UnitInput value={value} onChange={onChange} disabled={disabled} style={st} />;
  }
  if (f.type === "score") {
    return (
      <select value={value ?? ""} disabled={disabled} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} style={st}>
        <option value="">—</option>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    );
  }
  if (f.type === "epic") {
    return (
      <select value={value || ""} disabled={disabled} onChange={(e) => onChange(e.target.value)} style={st}>
        <option value="">Nenhum</option>
        {ctx.epics.map((e) => <option key={e.key} value={e.key}>{e.key} — {e.summary}</option>)}
      </select>
    );
  }
  if (f.type === "quarter") {
    const [q, y] = (value || "").split("/");
    const year = new Date().getFullYear();
    const years = [...new Set([year - 1, year, year + 1, year + 2, ...(y ? [Number(y)] : [])])].sort();
    const set = (nq, ny) => onChange(nq ? `${nq}/${ny || year}` : "");
    return (
      <div className="flex" style={{ gap: 6 }}>
        <select value={q || ""} disabled={disabled} onChange={(e) => set(e.target.value, y)} style={{ ...st, flex: 1 }}>
          <option value="">—</option>
          {["Q1", "Q2", "Q3", "Q4"].map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <select value={y || String(year)} disabled={disabled || !q} onChange={(e) => set(q, e.target.value)} style={{ ...st, flex: 1 }}>
          {years.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>
    );
  }
  if (f.type === "links") {
    return <LinksInput value={value} onChange={onChange} disabled={disabled} />;
  }
  if (f.type === "checkins") {
    return <CheckinsInput value={value} onChange={onChange} disabled={disabled} unit={draft.unit} target={toNum(draft.target)} baseline={toNum(draft.baseline)} />;
  }
  if (f.type === "epics") {
    const keys = value || [];
    const byKey = Object.fromEntries([...(ctx.tasks || []), ...ctx.epics].map((e) => [e.key, e]));
    const pool = f.pool(ctx, draft).filter((e) => !keys.includes(e.key));
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {keys.map((k) => (
          <div key={k} className="flex items-center" style={{ gap: 8 }}>
            {byKey[k] ? <EpicLine epic={byKey[k]} /> : <span style={{ flex: 1, fontSize: 12, color: T.ink2 }}>{k} (não encontrado)</span>}
            {!disabled && <button onClick={() => onChange(keys.filter((x) => x !== k))} style={{ ...linkBtn, color: T.ink2, fontSize: 11 }}>remover</button>}
          </div>
        ))}
        {keys.length === 0 && <Muted>Nenhum épico vinculado.</Muted>}
        {!disabled && (
          <EpicPicker pool={pool} onPick={(k) => onChange([...keys, k])} style={st} />
        )}
      </div>
    );
  }
  return (
    <input
      type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} step={f.type === "number" ? "any" : undefined}
      value={value ?? ""} placeholder={f.placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} style={st}
    />
  );
}

function LinksInput({ value, onChange, disabled }) {
  const { T } = useTheme();
  const list = value || [];
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const st = { ...fieldStyle(T), boxSizing: "border-box" };
  const add = () => {
    const u = url.trim();
    if (!u) return;
    const href = /^https?:\/\//i.test(u) ? u : `https://${u}`;
    let host = "";
    try { host = new URL(href).hostname; } catch (e) { return; }
    onChange([...list.filter((l) => l.url !== href), { label: label.trim() || host, url: href }]);
    setLabel("");
    setUrl("");
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {list.map((l) => (
        <div key={l.url} className="flex items-center" style={{ gap: 8, fontSize: 12 }}>
          <ExternalLink size={12} color={T.ink2} style={{ flexShrink: 0 }} />
          <a href={l.url} target="_blank" rel="noopener noreferrer" style={{ ...ellipsis, flex: 1, color: ACCENT, textDecoration: "none" }} title={l.url}>{l.label}</a>
          {!disabled && <button onClick={() => onChange(list.filter((x) => x.url !== l.url))} style={{ ...linkBtn, color: T.ink2, fontSize: 11 }}>remover</button>}
        </div>
      ))}
      {list.length === 0 && <Muted>Nenhum link.</Muted>}
      {!disabled && (
        <div className="flex items-center" style={{ gap: 6 }}>
          <input value={label} placeholder="Nome (ex.: Estudo de churn)" onChange={(e) => setLabel(e.target.value)} style={{ ...st, width: 150 }} />
          <input value={url} placeholder="https://…" onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} style={{ ...st, flex: 1, minWidth: 0 }} />
          <button onClick={add} style={btnStyle(T)}>Adicionar</button>
        </div>
      )}
    </div>
  );
}

/**
 * Da descoberta para a entrega: cria o épico no Jira a partir de uma solução (priorizada ou validada) ou,
 * pela oportunidade, cria a solução e o épico juntos. O épico já nasce ligado ao Key Result da oportunidade
 * e a solução guarda a chave dele. A oportunidade em si nunca vira épico.
 */
function EpicFromPlanningPanel({ kind, item, draft, setDraft }) {
  const { T } = useTheme();
  const { epics, jiraConfigured, createEpicNow } = useData();
  const { canCreateCard } = useAuth();
  const planning = usePlanning();
  const krLink = useEpicKrLink();
  const products = useProducts();
  const idx = usePlanIndex();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);

  const opp = kind === "opportunities" ? item : idx.oppById[item.opportunityId];
  const kr = opp ? idx.krById[opp.keyResultId] : null;
  const objective = kr ? idx.objectiveById[kr.objectiveId] : null;
  const defaultProduct = [kr && kr.product, objective && objective.product].find((p) => p && products.includes(p)) || "";
  const [form, setForm] = useState(() => ({
    name: item.name || "",
    product: defaultProduct,
    tipo: "",
    description: "", // o contexto (KR, oportunidade, solução, experimentos) vai no cabeçalho; aqui, o resto
  }));
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const field = fieldStyle(T);

  // O cabeçalho de contexto: o que o sistema sabe da cadeia KR → oportunidade → solução → experimentos.
  const headerFor = (solution) => buildEpicHeader({
    objective, keyResult: kr, opportunity: opp, solution,
    experiments: solution && solution.id ? planning.items.experiments.filter((x) => x.solutionId === solution.id) : [],
    appUrl: typeof window !== "undefined" ? window.location.origin : null,
  });
  // A solução como está salva agora (o `item` do painel é de quando ele abriu, antes de o épico existir).
  const current = kind === "solutions" ? planning.items.solutions.find((s) => s.id === item.id) || item : item;
  const updateHeader = async () => {
    setBusy(true);
    setError(null);
    setDone(null);
    const r = await jiraApi.updateEpic({ key: current.epicKey, header: headerFor(current) });
    setBusy(false);
    if (r.ok) setDone(`Cabeçalho de ${current.epicKey} atualizado no Jira. O resto da descrição não foi alterado.`);
    else setError(r.message || "Não foi possível atualizar o cabeçalho no Jira.");
  };

  const epicKey = kind === "solutions" ? draft.epicKey : null;
  const linkedEpic = epicKey ? epics.find((e) => e.key === epicKey) : null;
  if (kind === "solutions" && epicKey) {
    const canUpdate = canCreateCard && jiraConfigured === true && kr && current.epicKey === epicKey && !epicKey.startsWith("NOVO-");
    return (
      <div style={{ marginTop: 12, fontSize: 12.5, color: T.ink1 }}>
        {done && <p role="status" style={{ margin: "0 0 6px", fontSize: 12, color: DONE_COLOR }}>{done}</p>}
        {error && <p role="alert" style={{ margin: "0 0 6px", fontSize: 12, color: LATE_COLOR }}>{error}</p>}
        Épico: <a href={jiraUrl(epicKey)} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT, fontWeight: 500, textDecoration: "none" }}>{epicKey}</a>
        {linkedEpic ? <span> — {linkedEpic.summary} · {linkedEpic.status}</span> : null}
        {canUpdate && (
          <div style={{ marginTop: 8 }}>
            <button onClick={updateHeader} disabled={busy} title="Reescreve só o bloco de contexto no topo da descrição do épico" style={{ ...btnStyle(T), opacity: busy ? 0.6 : 1 }}>{busy ? "Atualizando…" : "Atualizar cabeçalho no Jira"}</button>
          </div>
        )}
      </div>
    );
  }
  if (!canCreateCard) return null;
  const ready = kind === "opportunities" || ["Priorizada", "Validada"].includes(item.status);
  if (!ready) return <Muted style={{ marginTop: 12 }}>Para criar o épico no Jira, a solução precisa estar Priorizada ou Validada (salve o status antes).</Muted>;
  if (jiraConfigured !== true) return <Muted style={{ marginTop: 12 }}>A integração com o Jira não está configurada neste ambiente: não dá para criar o épico daqui.</Muted>;
  if (!kr) return <Muted style={{ marginTop: 12 }}>A oportunidade não está ligada a um Key Result: ligue-a antes de criar o épico.</Muted>;

  const label = kind === "solutions" ? "Criar épico no Jira" : "Criar solução e épico";
  const run = async () => {
    const name = form.name.trim();
    if (!name) { setError("Dê um nome ao épico."); return; }
    if (!form.product) { setError("Escolha o produto: é o projeto do Jira onde o épico nasce."); return; }
    setBusy(true);
    setError(null);
    let solution = kind === "solutions" ? item : null;
    if (kind === "opportunities") {
      const r = await planning.create("solutions", { name, opportunityId: item.id, description: form.description, status: "Priorizada" });
      if (!r.ok) { setBusy(false); setError(r.message || "Não foi possível criar a solução."); return; }
      solution = r.data;
    }
    const e = await createEpicNow({ summary: name, project: form.product, description: form.description.trim(), tipo: form.tipo, header: headerFor(solution) });
    if (!e.ok) {
      setBusy(false);
      setError(kind === "opportunities" ? `A solução foi criada, mas o épico não: ${e.message}. Abra a solução e tente de novo.` : e.message);
      return;
    }
    const saved = await planning.update("solutions", solution.id, { epicKey: e.key });
    const linked = await krLink.assignToKr(e.key, kr.id);
    setBusy(false);
    if (kind === "solutions") setDraft((d) => ({ ...d, epicKey: e.key }));
    setOpen(false);
    setDone(`Épico ${e.key} criado no Jira${linked.ok ? ` e ligado ao Key Result "${kr.name}"` : ", mas não consegui ligá-lo ao Key Result — faça pelo drawer do card no Roadmap"}${saved.ok ? "" : "; não consegui gravar a chave na solução"}.${kind === "opportunities" ? " A solução também foi criada." : ""}`);
  };

  return (
    <div style={{ marginTop: 14, border: `1px dashed ${T.border2}`, borderRadius: 10, padding: 12 }}>
      {done && <p role="status" style={{ margin: "0 0 8px", fontSize: 12, color: DONE_COLOR }}>{done}</p>}
      {!open ? (
        <button onClick={() => { setDone(null); setOpen(true); }} style={btnStyle(T)}>{label}</button>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: T.ink0 }}>{label}</span>
          <Muted>O épico nasce no Jira já ligado ao Key Result “{kr.name}”.</Muted>
          <input value={form.name} onChange={(ev) => set({ name: ev.target.value })} placeholder="Nome do épico" style={{ ...field, width: "100%", boxSizing: "border-box" }} />
          <div className="flex" style={{ gap: 8 }}>
            <select value={form.product} onChange={(ev) => set({ product: ev.target.value })} style={{ ...field, flex: 1 }}>
              <option value="">Produto (projeto do Jira)…</option>
              {products.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select value={form.tipo} onChange={(ev) => set({ tipo: ev.target.value })} style={{ ...field, flex: 1 }}>
              <option value="">Tipo de entrega…</option>
              {TIPOS_ENTREGA.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <Muted>O cabeçalho do épico no Jira leva o Objetivo, o Key Result, a oportunidade, a solução e os experimentos.</Muted>
          <textarea rows={4} value={form.description} placeholder="Detalhes do trabalho (opcional) — vão depois do cabeçalho" onChange={(ev) => set({ description: ev.target.value })} style={{ ...field, width: "100%", boxSizing: "border-box", resize: "vertical", lineHeight: 1.45 }} />
          {error && <p role="alert" style={{ margin: 0, fontSize: 12, color: LATE_COLOR }}>{error}</p>}
          <div className="flex" style={{ gap: 8, justifyContent: "flex-end" }}>
            <button onClick={() => { setOpen(false); setError(null); }} disabled={busy} style={btnStyle(T)}>Cancelar</button>
            <button onClick={run} disabled={busy} style={{ ...btnStyle(T, true), opacity: busy ? 0.6 : 1 }}>{busy ? "Criando…" : "Criar"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function EditorDrawer({ editor, onClose }) {
  const { T } = useTheme();
  const { canCreateCard } = useAuth();
  const planning = usePlanning();
  const { epics } = useData();
  const products = useProducts();
  const idx = usePlanIndex();
  const { kind, item } = editor;
  const form = FORMS[kind];
  const [draft, setDraft] = useState(() => (item ? { ...item } : { ...editor.initial }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const ro = !canCreateCard;
  const { tasks } = useData();
  const people = useMemo(() => [...new Set([...epics, ...(tasks || [])].flatMap((x) => [x.assignee, x.reporter]).filter(Boolean))].sort(), [epics, tasks]);
  const ctx = { ...planning.items, epics, tasks: tasks || [], products, people, objectiveById: idx.objectiveById };

  const save = async () => {
    if (!String(draft.name || "").trim()) { setError("Dê um nome."); return; }
    const missing = form.fields.find((f) => f.required && !draft[f.key]);
    if (missing) { setError(`Escolha: ${missing.label}.`); return; }
    const payload = {};
    form.fields.forEach((f) => { if (f.key in draft) payload[f.key] = draft[f.key]; });
    setBusy(true);
    const r = item ? await planning.update(kind, item.id, payload) : await planning.create(kind, payload);
    setBusy(false);
    if (r.ok) onClose(); else setError(r.message || "Não foi possível salvar.");
  };

  const del = async () => {
    if (!window.confirm(`Excluir "${item.name}"?`)) return;
    setBusy(true);
    const r = await planning.remove(kind, item.id);
    setBusy(false);
    if (r.ok) onClose(); else setError(r.message || "Não foi possível excluir.");
  };

  return (
    <SideDrawer title={item ? form.title : `Novo: ${form.title}`} onClose={onClose}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {form.fields.map((f) => (
          <div key={f.key} style={{ width: f.third ? "calc(33.33% - 8px)" : f.half ? "calc(50% - 6px)" : "100%", display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 11.5, fontWeight: 500, color: T.ink1 }}>{f.label}</span>
            <FormInput field={f} value={draft[f.key]} onChange={(v) => setDraft((d) => ({
              ...d, [f.key]: v,
              ...(f.reset ? Object.fromEntries(f.reset.map((k) => [k, ""])) : {}),
              ...(f.derive ? f.derive(ctx, v, d) : {}),
              ...(f.mirror && v.length ? { [f.mirror]: v[v.length - 1].value } : {}),
            }))} ctx={ctx} draft={draft} disabled={ro} />
          </div>
        ))}
      </div>
      {kind === "experiments" && iceScore(draft) !== null && <Muted style={{ marginTop: 10 }}>ICE: {String(iceScore(draft)).replace(".", ",")}</Muted>}
      {(kind === "solutions" || kind === "opportunities") && item && <EpicFromPlanningPanel kind={kind} item={item} draft={draft} setDraft={setDraft} />}
      {error && <p style={{ marginTop: 12, fontSize: 12, color: LATE_COLOR }}>{error}</p>}
      {ro ? (
        <Muted style={{ marginTop: 16 }}>Somente leitura: só admin edita.</Muted>
      ) : (
        <div className="flex items-center justify-between" style={{ marginTop: 20 }}>
          {item ? <button onClick={del} disabled={busy} style={{ ...linkBtn, color: LATE_COLOR }}>Excluir</button> : <span />}
          <div className="flex" style={{ gap: 8 }}>
            <button onClick={onClose} style={btnStyle(T)}>Cancelar</button>
            <button onClick={save} disabled={busy} style={{ ...btnStyle(T, true), opacity: busy ? 0.6 : 1 }}>{busy ? "Salvando…" : "Salvar"}</button>
          </div>
        </div>
      )}
    </SideDrawer>
  );
}

/** `open(kind, item?, initial?)` abre o painel; `node` é o painel a renderizar. */
function useEditor() {
  const [editor, setEditor] = useState(null);
  const open = useCallback((kind, item = null, initial = {}) => setEditor({ kind, item, initial, n: Date.now() }), []);
  const close = useCallback(() => setEditor(null), []);
  return [open, editor ? <EditorDrawer key={editor.n} editor={editor} onClose={close} /> : null];
}

function NewButton({ label, onClick, disabled, title }) {
  const { T } = useTheme();
  const { canCreateCard } = useAuth();
  if (!canCreateCard) return null;
  return <button onClick={onClick} disabled={disabled} title={title} style={{ ...btnStyle(T, true), opacity: disabled ? 0.5 : 1, cursor: disabled ? "default" : "pointer" }}><Plus size={13} /> {label}</button>;
}

function ProductFilter({ value, onChange }) {
  const { T } = useTheme();
  const products = useProducts();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={fieldStyle(T)}>
      <option value="all">Todos os produtos</option>
      <option value={COMPANY_PRODUCT}>{COMPANY_PRODUCT}</option>
      {products.map((p) => <option key={p} value={p}>{p}</option>)}
    </select>
  );
}

function ScreenShell({ children }) {
  return <div className="pp-scroll" style={{ overflowY: "auto", flex: 1, padding: "20px 24px 40px" }}>{children}</div>;
}

/* ---- Peças comuns das telas de planejamento ---- */

function Kpi({ label, value, tone }) {
  const { T } = useTheme();
  const color = tone === "late" ? LATE_COLOR : tone === "done" ? DONE_COLOR : T.ink0;
  return (
    <div style={{ ...cardStyle(T), padding: "12px 14px", minWidth: 140, flex: 1 }}>
      <div style={{ fontSize: 11.5, color: T.ink2 }}>{label}</div>
      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 700, color, marginTop: 2 }}>{value}</div>
    </div>
  );
}

/* ---- Diretoria: a visão de leitura para quem decide ---- */

const HEALTH_LABEL = { on_track: ["No prazo", "done"], risk: ["Em risco", "soon"], late: ["Atrasado", "late"], done: ["Atingido", "done"], idle: ["Não avaliado", null] };
const HEALTH_COLOR = { on_track: DONE_COLOR, risk: SOON_COLOR, late: LATE_COLOR, done: DONE_COLOR, idle: "#8b8b8d", unscheduled: "#8b8b8d" };
const STAGE_LABEL = Object.fromEntries(FUNNEL_STAGES);

function HealthBadge({ health, reason }) {
  const [label, tone] = HEALTH_LABEL[health] || HEALTH_LABEL.idle;
  return <span title={reason || undefined}><StatusBadge tone={tone}>{label}</StatusBadge></span>;
}

/** Projeto (épico) numa linha: bolinha da saúde, chave (link do Jira), nome e etapa. */
function DirectorEpicLine({ epic, health, stage }) {
  const { T } = useTheme();
  const tip = { on_track: "No prazo", late: "Atrasado: a barra no Gantt já terminou", done: "Concluído", unscheduled: "Sem data no Gantt" }[health];
  return (
    <div className="flex items-center" style={{ gap: 8, minWidth: 0, fontSize: 12 }}>
      <span title={tip} style={{ width: 7, height: 7, borderRadius: 999, background: HEALTH_COLOR[health], flexShrink: 0 }} />
      <a href={jiraUrl(epic.key)} target="_blank" rel="noopener noreferrer" style={{ color: T.ink1, fontWeight: 500, textDecoration: "none", flexShrink: 0 }}>{epic.key}</a>
      <span style={{ ...ellipsis, color: T.ink0, flex: 1, minWidth: 0 }}>{epic.summary}</span>
      {stage && <span style={{ color: T.ink2, fontSize: 11, flexShrink: 0 }}>{STAGE_LABEL[stage]}</span>}
    </div>
  );
}

function DirectorScreen() {
  const { T } = useTheme();
  const { items, status } = usePlanning();
  const idx = usePlanIndex();
  const { epics, positions, customEpicsShown, filaProdutoOrder, filaUxOrder } = useData();
  const products = useProducts();
  const now = useNow();
  const [product, setProduct] = useState("all");

  const queues = useMemo(() => ({ filaProdutoOrder, filaUxOrder }), [filaProdutoOrder, filaUxOrder]);
  // Projetos = épicos reais do Jira (rascunho ainda não criado não conta).
  const cards = useMemo(
    () => mergeCustomEpics(epics, customEpicsShown).filter((e) => !e.key.startsWith("NOVO-") && (product === "all" || e.project === product)),
    [epics, customEpicsShown, product],
  );
  const view = useMemo(() => {
    const inProduct = (prods) => product === "all" || prods.includes(product);
    const objectives = items.objectives
      .filter((o) => o.status !== "Cancelado" && inProduct([o.product, ...idx.krsOfObjective(o.id).flatMap(idx.productsOfKr)].filter(Boolean)))
      .map((o) => {
        const krs = idx.krsOfObjective(o.id)
          .filter((k) => k.status !== "Cancelado" && inProduct(idx.productsOfKr(k)))
          .map((kr) => ({
            kr,
            h: krHealth(kr, { objective: o, now }),
            epics: idx.epicsOf(kr.epicKeys).filter((e) => isEpicOpen(e) || isEpicDone(e)).map((e) => ({ e, health: epicHealth(e, positions[e.key], now), stage: isEpicDone(e) ? null : stageOf(e, queues) })),
          }));
        return { o, krs, health: objectiveHealth(krs.map((x) => x.h.health)) };
      });
    const allKrs = objectives.flatMap((x) => x.krs);
    const count = (h) => allKrs.filter((x) => x.h.health === h).length;
    const loose = withoutKr(cards, queues, (c) => !!okrOf(c, idx));
    return {
      objectives,
      counts: { on_track: count("on_track"), risk: count("risk"), late: count("late"), done: count("done") },
      funnel: funnel(cards, queues),
      timeline: quarterTimeline(cards, positions, { now, products }),
      recent: recentDeliveries(cards, positions, { now }),
      loose,
    };
  }, [items, idx, cards, positions, queues, now, product, products]);
  if (status === "error") return <PlanningLoadError />;

  const { objectives, counts, funnel: stages, timeline, recent, loose } = view;
  const maxStage = Math.max(1, ...stages.map((s) => s.count));
  const fmtDM = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  const MAX_EPICS_PER_KR = 5;

  return (
    <ScreenShell>
      <PageTitle title="Diretoria" sub="Objetivos, Key Results e os projetos que os movem: saúde, etapa e prazos">
        <ProductFilter value={product} onChange={setProduct} />
      </PageTitle>

      <div className="flex" style={{ gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <Kpi label="Objetivos ativos" value={objectives.length} />
        <Kpi label="Key Results no prazo" value={counts.on_track} tone={counts.on_track ? "done" : null} />
        <Kpi label="Key Results em risco" value={counts.risk} />
        <Kpi label="Key Results atrasados" value={counts.late} tone={counts.late ? "late" : null} />
        <Kpi label="Key Results atingidos" value={counts.done} tone={counts.done ? "done" : null} />
        <Kpi label="Projetos andando sem KR" value={loose.length} tone={loose.length ? "late" : "done"} />
      </div>

      <div style={{ marginBottom: 24 }}>
        <SectionTitleRow title="Objetivos, Key Results e projetos" />
        {objectives.length === 0 && <Muted>Nenhum objetivo{product !== "all" ? " neste produto" : ""}. Cadastre em Objetivos.</Muted>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: 12 }}>
          {objectives.map(({ o, krs, health }) => (
            <div key={o.id} style={cardStyle(T)}>
              <div className="flex items-center" style={{ gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: T.ink0 }}>{o.name}</span>
                <HealthBadge health={health} />
                {o.product && <ProductBadges products={[o.product]} />}
                {fmtPeriod(o) && <Badge bg={T.bg2} color={T.ink1}>{fmtPeriod(o)}</Badge>}
              </div>
              {o.goal && <div style={{ margin: "0 0 10px" }}><ObjectiveGoal goal={o.goal} /></div>}
              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 10 }}>
                {krs.map(({ kr, h, epics: linked }) => (
                  <div key={kr.id}>
                    <div className="flex items-center justify-between" style={{ gap: 8, marginBottom: 4 }}>
                      <span className="flex items-center" style={{ gap: 8, minWidth: 0 }}>
                        <span style={{ ...ellipsis, fontSize: 12.5, color: T.ink0, fontWeight: 500 }}>{kr.name}</span>
                        {kr.owner && <OwnerTag name={kr.owner} />}
                      </span>
                      <HealthBadge health={h.health} reason={h.reason} />
                    </div>
                    <div className="flex items-center" style={{ gap: 8 }}><div style={{ flex: 1, minWidth: 0 }}><KrProgress kr={kr} /></div><WeeklySpark checkins={kr.checkins} target={kr.target} /></div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 6, paddingLeft: 2 }}>
                      {linked.slice(0, MAX_EPICS_PER_KR).map(({ e, health: eh, stage }) => <DirectorEpicLine key={e.key} epic={e} health={eh} stage={stage} />)}
                      {linked.length > MAX_EPICS_PER_KR && <Muted>+{linked.length - MAX_EPICS_PER_KR} projetos</Muted>}
                      {linked.length === 0 && <Muted style={{ fontStyle: "italic" }}>Nenhum projeto ligado a este Key Result.</Muted>}
                    </div>
                  </div>
                ))}
                {krs.length === 0 && <Muted>Sem Key Results.</Muted>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16, alignItems: "start", marginBottom: 24 }}>
        <div>
          <SectionTitleRow title="Onde estão os projetos" />
          <div style={{ ...cardStyle(T), display: "flex", flexDirection: "column", gap: 8 }}>
            {stages.map((s) => (
              <div key={s.key} className="flex items-center" style={{ gap: 10 }} title={s.items.slice(0, 12).map((c) => `${c.key} ${c.summary}`).join("\n")}>
                <span style={{ width: 110, fontSize: 12, color: T.ink1, flexShrink: 0 }}>{s.label}</span>
                <div style={{ flex: 1, height: 14, borderRadius: 4, background: T.bg2, overflow: "hidden" }}>
                  <div style={{ width: `${(s.count / maxStage) * 100}%`, height: "100%", background: ACCENT, opacity: s.key === "backlog" ? 0.35 : 0.85 }} />
                </div>
                <span style={{ width: 26, textAlign: "right", fontSize: 12.5, fontWeight: 600, color: T.ink0 }}>{s.count}</span>
              </div>
            ))}
            <Muted style={{ marginTop: 2 }}>Projetos em aberto por etapa. Passe o mouse na barra para ver quais.</Muted>
          </div>
        </div>

        <div>
          <SectionTitleRow title="Andando sem Key Result" />
          <div style={{ ...cardStyle(T), padding: 0 }}>
            {loose.slice(0, 10).map((c, n) => (
              <div key={c.key} style={{ padding: "8px 14px", borderTop: n ? `1px solid ${T.border2}` : "none" }}>
                <DirectorEpicLine epic={c} health={epicHealth(c, positions[c.key], now)} stage={stageOf(c, queues)} />
              </div>
            ))}
            {loose.length > 10 && <div style={{ padding: "8px 14px", borderTop: `1px solid ${T.border2}` }}><Muted>+{loose.length - 10} projetos</Muted></div>}
            {loose.length === 0 && <div style={{ padding: 14 }}><Muted>Todo projeto em andamento está ligado a um Key Result.</Muted></div>}
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 24 }}>
        <SectionTitleRow title="Linha do tempo por trimestre" />
        <div style={{ ...cardStyle(T), padding: 0, overflowX: "auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: `140px repeat(${timeline.columns.length}, minmax(190px, 1fr))`, minWidth: 140 + timeline.columns.length * 190 }}>
            <div style={{ padding: "8px 12px", borderBottom: `1px solid ${T.border2}` }} />
            {timeline.columns.map((c) => (
              <div key={c.key} style={{ padding: "8px 12px", fontSize: 12, fontWeight: 600, color: c.isCurrent ? ACCENT : T.ink1, borderBottom: `1px solid ${T.border2}`, borderLeft: `1px solid ${T.border2}`, background: c.isCurrent ? "rgba(81,102,230,0.06)" : "transparent" }}>
                {c.label}{c.isCurrent && " · atual"}
              </div>
            ))}
            {timeline.rows.map((row) => (
              <React.Fragment key={row.product}>
                <div style={{ padding: "10px 12px", fontSize: 12.5, fontWeight: 600, color: T.ink0, borderTop: `1px solid ${T.border2}` }}>{row.product}</div>
                {timeline.columns.map((c) => {
                  const list = row.cells[c.key] || [];
                  return (
                    <div key={c.key} style={{ padding: "8px 12px", borderTop: `1px solid ${T.border2}`, borderLeft: `1px solid ${T.border2}`, background: c.isCurrent ? "rgba(81,102,230,0.06)" : "transparent", display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
                      {list.slice(0, 4).map((e) => (
                        <div key={e.key} className="flex items-center" style={{ gap: 6, minWidth: 0, fontSize: 11.5 }} title={`${e.key} · ${e.summary} · ${fmtDM(e.when)}`}>
                          <span style={{ width: 6, height: 6, borderRadius: 999, background: HEALTH_COLOR[e.health], flexShrink: 0 }} />
                          <span style={{ ...ellipsis, color: T.ink0 }}>{e.summary}</span>
                        </div>
                      ))}
                      {list.length > 4 && <Muted>+{list.length - 4}</Muted>}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
          {timeline.rows.length === 0 && <div style={{ padding: 14 }}><Muted>Nenhum projeto com data no Gantt ou entregue nesses trimestres.</Muted></div>}
        </div>
        <Muted style={{ marginTop: 6 }}>Cada projeto aparece no trimestre em que a barra termina no Gantt, ou em que foi entregue. Verde: no prazo ou concluído · vermelho: atrasado.</Muted>
      </div>

      <div>
        <SectionTitleRow title="Entregas recentes" />
        <div style={{ ...cardStyle(T), padding: 0 }}>
          {recent.map(({ card, when }, n) => (
            <div key={card.key} className="flex items-center" style={{ gap: 10, padding: "8px 14px", borderTop: n ? `1px solid ${T.border2}` : "none" }}>
              <span style={{ fontSize: 11.5, color: T.ink2, width: 44, flexShrink: 0 }}>{fmtDM(when)}</span>
              <div style={{ flex: 1, minWidth: 0 }}><DirectorEpicLine epic={card} health="done" stage={null} /></div>
              {card.project && <ProductBadges products={[card.project]} />}
            </div>
          ))}
          {recent.length === 0 && <div style={{ padding: 14 }}><Muted>Nenhum projeto concluído nas últimas 6 semanas.</Muted></div>}
        </div>
      </div>
    </ScreenShell>
  );
}

/* ---- Objetivos: cada um com os Key Results que o provam e o movem ---- */

function OwnerTag({ name }) {
  const { T } = useTheme();
  return (
    <span className="flex items-center" style={{ gap: 4, flexShrink: 0 }} title={`Responsável: ${name}`}>
      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, borderRadius: 999, background: T.bg2, color: T.ink1, fontSize: 8, fontWeight: 700, textTransform: "uppercase" }}>{initials(name)}</span>
      <span style={{ fontSize: 11, color: T.ink1, whiteSpace: "nowrap" }}>{shortName(name)}</span>
    </span>
  );
}

/** Uma linha de KR: nome, responsável, quarter; o número (se tiver meta) e o
    andamento das issues dos épicos dele. */
/** Setas de subir/descer: só para quem edita; some o que não dá para fazer (já está na ponta). */
function MoveButtons({ onMove, canUp, canDown, label }) {
  const { T } = useTheme();
  const { canCreateCard } = useAuth();
  if (!canCreateCard) return null;
  const arrow = (dir, enabled, Icon, title) => (
    <button onClick={() => enabled && onMove(dir)} disabled={!enabled} title={`${title} ${label}`} aria-label={`${title} ${label}`}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 22, height: 22, borderRadius: 6, border: `1px solid ${T.border2}`, background: T.bg1, color: enabled ? T.ink1 : T.ink2, opacity: enabled ? 1 : 0.4, cursor: enabled ? "pointer" : "default", padding: 0 }}>
      <Icon size={13} />
    </button>
  );
  return <span className="flex items-center" style={{ gap: 3, flexShrink: 0 }}>{arrow("up", canUp, ChevronUp, "Subir")}{arrow("down", canDown, ChevronDown, "Descer")}</span>;
}

/** Key Result numa linha que abre para os detalhes: o resumo (número, status, responsável) sempre à vista;
    links, épicos ligados e a análise das issues aparecem ao expandir. */
function KrCard({ kr, expanded, onToggle, onOpen, onMove, canUp, canDown }) {
  const { T } = useTheme();
  const idx = usePlanIndex();
  const hasMetric = isNum(kr.target);
  const order = { doing: 0, todo: 1, done: 2 };
  const krEpics = idx.epicsOf(kr.epicKeys).sort((a, b) => order[epicBucket(a)] - order[epicBucket(b)]);
  const issues = idx.issuesOf(kr.epicKeys);
  const nEpics = (kr.epicKeys || []).length;
  return (
    <div style={{ borderRadius: 8, border: `1px solid ${T.border2}`, background: T.bg1 }}>
      <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) auto", gap: "6px 10px", alignItems: "center", padding: "8px 10px" }}>
        <button onClick={onToggle} aria-expanded={expanded} title={expanded ? "Recolher detalhes" : "Ver épicos e análise"} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, border: "none", background: "transparent", color: T.ink1, cursor: "pointer", padding: 0 }}>
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        <div className="flex items-center" style={{ gap: 6, minWidth: 0 }}>
          <button onClick={onOpen} title={kr.name} style={{ ...linkBtn, ...ellipsis, color: T.ink0, fontSize: 13, fontWeight: 500 }}>{kr.name}</button>
          {kr.quarter && <Badge bg="rgba(81,102,230,0.12)" color={ACCENT}>{kr.quarter}</Badge>}
        </div>
        <span className="flex items-center" style={{ gap: 6 }}>
          <MoveButtons onMove={onMove} canUp={canUp} canDown={canDown} label="Key Result" />
          <button onClick={onOpen} style={btnStyle(T)}>Editar</button>
        </span>
        <div style={{ gridColumn: "2 / -1", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <StatusBadge tone={statusTone(kr.status)}>{kr.status}</StatusBadge>
          {hasMetric && <CheckinBadge item={kr} activeStatuses={KR_ACTIVE_STATUSES} />}
          <DueBadge item={kr} doneStatus={KR_DONE_STATUSES} />
          {kr.owner ? <OwnerTag name={kr.owner} /> : <span style={{ fontSize: 11, color: T.ink2 }}>sem responsável</span>}
          <ProductBadges products={idx.productsOfKr(kr)} />
          <span style={{ fontSize: 11, color: T.ink2 }}>{nEpics} {nEpics === 1 ? "épico" : "épicos"}</span>
        </div>
        {(hasMetric || issues.length > 0) && (
          <div style={{ gridColumn: "2 / -1", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            {hasMetric && <div className="flex items-center" style={{ gap: 8, flex: "1 1 260px", minWidth: 0 }}><KrProgress kr={kr} /><WeeklySpark checkins={kr.checkins} target={kr.target} /></div>}
            {issues.length > 0 && <div style={{ flex: "1 1 200px", minWidth: 0 }}><IssueBuckets issues={issues} /></div>}
          </div>
        )}
      </div>
      {expanded && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, borderTop: `1px solid ${T.border2}`, padding: "10px 12px" }}>
          {(kr.links || []).length > 0 && <div style={{ marginBottom: 6 }}><LinkChips links={kr.links} /></div>}
          {krEpics.length > 0 && <div style={{ marginBottom: 4 }}><EpicBuckets epics={krEpics} /></div>}
          {krEpics.map((e) => <EpicLine key={e.key} epic={e} showAssignee />)}
          {krEpics.length === 0 && <Muted>Nenhum épico. Vincule em Editar, ou pelo drawer do card no Roadmap.</Muted>}
          <IssueAnalysis issues={issues} />
        </div>
      )}
    </div>
  );
}

function OkrScreen() {
  const { T } = useTheme();
  const { epics } = useData();
  const { items, status, move } = usePlanning();
  const idx = usePlanIndex();
  const [product, setProduct] = useState("all");
  const [expanded, setExpanded] = useState(() => new Set());
  const [moveError, setMoveError] = useState(null);
  const [open, editorNode] = useEditor();
  if (status === "error") return <PlanningLoadError />;

  const toggle = (id) => setExpanded((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  const visibleKrs = items.keyResults.filter((k) => product === "all" || idx.productsOfKr(k).includes(product));
  const groups = items.objectives
    .map((o) => ({ o, krs: visibleKrs.filter((k) => k.objectiveId === o.id) }))
    .filter((g) => product === "all" || g.krs.length || g.o.product === product);
  const orphans = visibleKrs.filter((k) => !idx.objectiveById[k.objectiveId]);
  const looseEpics = epics.filter((e) => !idx.krByEpic[e.key] && (product === "all" || e.project === product)).length;
  const allIds = visibleKrs.map((k) => k.id);
  const allOpen = allIds.length > 0 && allIds.every((id) => expanded.has(id));
  // Subir/descer anda entre os itens que estão na tela (com o filtro de produto, pula os escondidos).
  const reorder = async (kind, visibleIds, id, direction) => {
    const target = moveTarget(visibleIds, id, direction);
    if (!target) return;
    setMoveError(null);
    const r = await move(kind, id, target.relativeTo, target.position);
    if (!r.ok && r.message) setMoveError(r.message);
  };
  const objectiveIds = groups.map((g) => g.o.id);
  const krCard = (kr, siblings) => {
    const ids = siblings.map((k) => k.id);
    const at = ids.indexOf(kr.id);
    return <KrCard key={kr.id} kr={kr} expanded={expanded.has(kr.id)} onToggle={() => toggle(kr.id)} onOpen={() => open("keyResults", kr)}
      onMove={(dir) => reorder("keyResults", ids, kr.id, dir)} canUp={at > 0} canDown={at !== -1 && at < ids.length - 1} />;
  };

  return (
    <ScreenShell>
      <PageTitle title="Objetivos e Key Results" sub={`Cada objetivo tem Key Results: o número que prova o resultado e os épicos que o movem · ${looseEpics} ${looseEpics === 1 ? "épico" : "épicos"} sem Key Result`}>
        <ProductFilter value={product} onChange={setProduct} />
        {allIds.length > 0 && (
          <button onClick={() => setExpanded(allOpen ? new Set() : new Set(allIds))} style={btnStyle(T)}>{allOpen ? "Recolher tudo" : "Expandir tudo"}</button>
        )}
        <NewButton label="Objetivo" onClick={() => open("objectives", null, { status: "Em andamento" })} />
      </PageTitle>
      {status === "idle" && items.objectives.length === 0 && <Muted>Nenhum objetivo ainda. Comece por um, ex.: “Engajamento na Flix”.</Muted>}
      {moveError && (
        <p role="alert" style={{ margin: "0 0 10px", fontSize: 12, color: LATE_COLOR }}>
          {moveError} <button onClick={() => setMoveError(null)} style={{ ...linkBtn, color: T.ink1, fontSize: 12 }}>fechar</button>
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {groups.map(({ o, krs }) => (
          <div key={o.id} style={cardStyle(T)}>
            <div className="flex items-center justify-between" style={{ gap: 10 }}>
              <div className="flex items-center" style={{ gap: 8, minWidth: 0, flexWrap: "wrap" }}>
                <Target size={16} color={ACCENT} />
                <button onClick={() => open("objectives", o)} style={{ ...linkBtn, ...ellipsis, color: T.ink0, fontSize: 15, fontWeight: 600, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{o.name}</button>
                {o.product && <ProductBadges products={[o.product]} />}
                {fmtPeriod(o) && <Badge bg={T.bg2} color={T.ink1}>{fmtPeriod(o)}</Badge>}
                <StatusBadge tone={statusTone(o.status)}>{o.status}</StatusBadge>
              </div>
              <span className="flex items-center" style={{ gap: 8, flexShrink: 0 }}>
                <MoveButtons onMove={(dir) => reorder("objectives", objectiveIds, o.id, dir)} canUp={objectiveIds.indexOf(o.id) > 0} canDown={objectiveIds.indexOf(o.id) < objectiveIds.length - 1} label="objetivo" />
                <NewButton label="Key Result" onClick={() => open("keyResults", null, { objectiveId: o.id, product: o.product || "", status: "Em andamento", epicKeys: [], links: [] })} />
              </span>
            </div>
            {o.goal && <ObjectiveGoal goal={o.goal} />}
            {o.description && <Muted style={{ marginTop: 6 }}>{o.description}</Muted>}
            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              {krs.map((kr) => krCard(kr, krs))}
              {krs.length === 0 && <Muted>{product === "all" ? "Sem Key Results. Cadastre o primeiro: o número que prova este objetivo e os épicos que o movem." : "Nenhum Key Result deste objetivo neste produto."}</Muted>}
            </div>
          </div>
        ))}
        {orphans.length > 0 && (
          <div style={cardStyle(T)}>
            <div className="flex items-center" style={{ gap: 8 }}>
              <Target size={16} color={T.ink2} />
              <span style={{ fontSize: 15, fontWeight: 600, color: T.ink0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Sem objetivo</span>
              <Muted>Key Results sem objetivo: abra um e escolha o objetivo.</Muted>
            </div>
            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>{orphans.map((kr) => krCard(kr, [kr]))}</div>
          </div>
        )}
      </div>
      {editorNode}
    </ScreenShell>
  );
}

/* ---- Gantt de Objetivos e Key Results ---- */

const GANTT_LABEL_W = 340;
const GANTT_FALLBACK_MONTH_W = 110; // largura do mês até a tela ser medida
const GANTT_VISIBLE_MONTHS = 6; // quantos meses cabem na tela de cada vez; o resto, rolando para os lados
const GANTT_MONTHS_BEFORE_TODAY = 2; // ao abrir, quantos meses antes do de hoje aparecem à esquerda
/** O Gantt sempre cobre 2026 e 2027 (barras fora desse período esticam a janela). */
const GANTT_INCLUDE = { start: new Date(2026, 0, 1), end: new Date(2028, 0, 1) };
const GANTT_ROW_H = 34;
const GANTT_HEALTH_NAME = { on_track: "No prazo", risk: "Em risco", late: "Atrasado", done: "Atingido", idle: "Não avaliado", unscheduled: "Sem data" };

function OkrGanttScreen() {
  const { T } = useTheme();
  const { items, status } = usePlanning();
  const idx = usePlanIndex();
  const { positions } = useData();
  const now = useNow();
  const [open, editorNode] = useEditor();
  const [product, setProduct] = useState("all");
  const [showEpics, setShowEpics] = useState(false);

  const gantt = useMemo(() => {
    const inProduct = (prods) => product === "all" || prods.includes(product);
    const objectives = items.objectives.filter((o) => o.status !== "Cancelado" && inProduct([o.product, ...idx.krsOfObjective(o.id).flatMap(idx.productsOfKr)].filter(Boolean)));
    const ids = new Set(objectives.map((o) => o.id));
    const keyResults = items.keyResults.filter((k) => k.status !== "Cancelado" && ids.has(k.objectiveId) && inProduct(idx.productsOfKr(k)));
    const monday = mondayOf(now);
    const epicsOfKr = (kr) => idx.epicsOf(kr.epicKeys).map((e) => {
      const pos = positions[e.key];
      const end = scheduleEnd(pos, now);
      const weeks = pos && Number.isInteger(pos.durationWeeks) ? pos.durationWeeks : 2;
      const start = end ? new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + pos.startWeek * 7) : null;
      return { key: e.key, summary: e.summary, status: e.status, start, end, health: epicHealth(e, pos, now), weeks };
    });
    return buildOkrGantt({ objectives, keyResults, today: now, epicsOfKr, showEpics, include: GANTT_INCLUDE });
  }, [items, idx, positions, now, product, showEpics]);
  const { rows, range, months, todayFraction, undated } = gantt;
  const scrollRef = useRef(null);
  const hasRows = rows.length > 0;
  // A área do gráfico (a tela menos a coluna dos nomes) é dividida em GANTT_VISIBLE_MONTHS meses; o resto se alcança rolando.
  const [viewW, setViewW] = useState(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const measure = () => setViewW(el.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasRows]);
  const monthW = viewW > GANTT_LABEL_W + 120 ? (viewW - GANTT_LABEL_W) / GANTT_VISIBLE_MONTHS : GANTT_FALLBACK_MONTH_W;
  const timelineW = months.length * monthW;
  // Abre com o mês de hoje à vista, com um pouco do passado antes dele (e não em janeiro de 2026).
  const todayMonth = months.findIndex((m) => now >= m.start && now < m.end);
  const scrollToToday = useCallback((behavior = "auto") => {
    const el = scrollRef.current;
    if (!el || todayMonth === -1) return;
    el.scrollTo({ left: Math.max(0, (todayMonth - GANTT_MONTHS_BEFORE_TODAY) * monthW), behavior });
  }, [todayMonth, monthW]);
  const scrolledFor = useRef("");
  useEffect(() => {
    // Só no primeiro desenho com a largura medida (e se mudar o período): redimensionar não tira o lugar de quem rolou.
    const key = `${hasRows}:${months.length}:${viewW > 0}`;
    if (!hasRows || viewW === 0 || scrolledFor.current === key) return;
    scrolledFor.current = key;
    scrollToToday();
  }, [hasRows, viewW, months.length, scrollToToday]);
  const scrollMonths = (n) => scrollRef.current && scrollRef.current.scrollBy({ left: n * monthW, behavior: "smooth" });
  if (status === "error") return <PlanningLoadError />;

  const fmt = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(2)}`;
  const color = (h) => HEALTH_COLOR[h] || HEALTH_COLOR.idle;
  const labelBg = T.bg0;

  // Abrir o objetivo/KR é para todo mundo: quem não edita vê os campos desabilitados.
  const openRow = (row) => { if (row.type === "objective") open("objectives", row.item); else if (row.type === "kr") open("keyResults", row.item); else window.open(jiraUrl(row.item.key), "_blank", "noopener"); };
  const labelOf = (row) => {
    if (row.type === "objective") {
      return (
        <button onClick={() => openRow(row)} title={row.item.name} style={{ ...linkBtn, ...ellipsis, display: "flex", alignItems: "center", gap: 6, color: T.ink0, fontSize: 13, fontWeight: 700 }}>
          <Target size={14} color={ACCENT} style={{ flexShrink: 0 }} /><span style={ellipsis}>{row.item.name}</span>
        </button>
      );
    }
    if (row.type === "kr") {
      return (
        <div className="flex items-center" style={{ gap: 6, minWidth: 0, paddingLeft: 20 }}>
          <button onClick={() => openRow(row)} title={`${row.item.name}${row.reason ? ` — ${row.reason}` : ""}`} style={{ ...linkBtn, ...ellipsis, flex: "1 1 auto", minWidth: 0, textAlign: "left", color: T.ink0, fontSize: 12.5, fontWeight: 500 }}>
            {row.item.name}
          </button>
          <span style={{ flexShrink: 0 }}><StatusBadge tone={statusTone(row.item.status)}>{row.item.status}</StatusBadge></span>
        </div>
      );
    }
    return (
      <div className="flex items-center" style={{ gap: 6, minWidth: 0, paddingLeft: 40 }}>
        <a href={jiraUrl(row.item.key)} target="_blank" rel="noopener noreferrer" title={row.item.summary} style={{ ...ellipsis, flex: "1 1 auto", minWidth: 0, color: T.ink1, fontSize: 11.5, textDecoration: "none" }}>
          {row.item.key} · {row.item.summary}
        </a>
        {row.item.status && <span style={{ flexShrink: 0, fontSize: 10.5, color: T.ink2 }}>{row.item.status}</span>}
      </div>
    );
  };

  const barOf = (row) => {
    if (!row.span) return <span style={{ position: "absolute", left: 8, top: 9, fontSize: 11, color: T.ink2, fontStyle: "italic" }}>sem prazo</span>;
    const g = barGeometry(row.span, range);
    const c = color(row.health);
    const tip = row.type === "epic"
      ? `${row.item.key} · ${row.item.summary}\n${fmt(row.span.start)} → ${fmt(row.span.end)} · ${GANTT_HEALTH_NAME[row.health] || ""}`
      : `${row.item.name}${row.type === "kr" && row.item.status ? ` [${row.item.status}]` : ""}\n${fmt(row.span.start)} → ${fmt(row.span.end)} · ${GANTT_HEALTH_NAME[row.health] || ""}${row.type === "kr" && row.progress !== null && row.progress !== undefined ? ` · ${row.progress}% da meta` : ""}${row.reason && row.type === "kr" ? `\n${row.reason}` : ""}`;
    const h = row.type === "objective" ? 12 : row.type === "kr" ? 18 : 12;
    const pct = row.type === "kr" && isNum(row.progress) ? row.progress : row.type === "epic" && row.health === "done" ? 100 : 0;
    return (
      <div title={tip} onClick={() => openRow(row)} style={{ cursor: "pointer", position: "absolute", left: `${g.left * 100}%`, width: `${g.width * 100}%`, top: (GANTT_ROW_H - h) / 2, height: h, borderRadius: row.type === "objective" ? 3 : 5, border: `1px solid ${c}`, background: `${c}${row.type === "objective" ? "55" : "26"}`, overflow: "hidden" }}>
        {pct > 0 && <div style={{ width: `${pct}%`, height: "100%", background: c, opacity: 0.75 }} />}
      </div>
    );
  };

  return (
    <ScreenShell>
      <PageTitle title="Gantt de Objetivos e KRs" sub="Cada barra vai do início do objetivo até o prazo; o preenchimento é o progresso e a cor é a saúde">
        <ProductFilter value={product} onChange={setProduct} />
        {rows.length > 0 && (
          <span className="flex items-center" style={{ gap: 4 }}>
            <button onClick={() => scrollMonths(-1)} title="Um mês para trás" aria-label="Um mês para trás" style={{ ...btnStyle(T), padding: "6px 8px" }}><ChevronLeft size={14} /></button>
            <button onClick={() => scrollToToday("smooth")} title="Voltar para o mês de hoje" style={btnStyle(T)}>Hoje</button>
            <button onClick={() => scrollMonths(1)} title="Um mês para a frente" aria-label="Um mês para a frente" style={{ ...btnStyle(T), padding: "6px 8px" }}><ChevronRight size={14} /></button>
          </span>
        )}
        <label className="flex items-center" style={{ gap: 6, fontSize: 12, color: T.ink1, cursor: "pointer" }}>
          <input type="checkbox" checked={showEpics} onChange={(e) => setShowEpics(e.target.checked)} style={{ accentColor: ACCENT }} />
          Mostrar épicos agendados
        </label>
      </PageTitle>

      <div className="flex items-center" style={{ gap: 14, flexWrap: "wrap", marginBottom: 12, fontSize: 11.5, color: T.ink1 }}>
        {["on_track", "risk", "late", "done", "idle"].map((h) => (
          <span key={h} className="flex items-center" style={{ gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: color(h) }} />{GANTT_HEALTH_NAME[h]}</span>
        ))}
        <span className="flex items-center" style={{ gap: 5 }}><span style={{ width: 0, height: 12, borderLeft: `1.5px dashed ${ACCENT}` }} />hoje</span>
      </div>

      {rows.length === 0 && <Muted>Nenhum objetivo com datas{product !== "all" ? " neste produto" : ""}. Defina o início e o fim em Objetivos e KRs.</Muted>}
      {rows.length > 0 && (
        <div ref={scrollRef} className="pp-scroll" style={{ overflowX: "auto", border: `1px solid ${T.border2}`, borderRadius: 10, background: labelBg }}>
          <div style={{ position: "relative", width: GANTT_LABEL_W + timelineW, minWidth: "100%" }}>
            {/* Colunas dos meses e linha de hoje, atrás das linhas */}
            <div style={{ position: "absolute", left: GANTT_LABEL_W, top: 0, bottom: 0, width: timelineW, pointerEvents: "none", zIndex: 0 }}>
              {months.map((m, i) => <div key={m.key} style={{ position: "absolute", left: i * monthW, top: 0, bottom: 0, borderLeft: `1px solid ${T.border1}` }} />)}
              {todayFraction >= 0 && todayFraction <= 1 && <div style={{ position: "absolute", left: `${todayFraction * 100}%`, top: 0, bottom: 0, borderLeft: `1.5px dashed ${ACCENT}`, opacity: 0.8, zIndex: 1 }} />}
            </div>

            <div className="flex" style={{ height: 30, borderBottom: `1px solid ${T.border2}` }}>
              <div style={{ position: "sticky", left: 0, zIndex: 3, width: GANTT_LABEL_W, flexShrink: 0, background: labelBg, borderRight: `1px solid ${T.border2}` }} />
              <div style={{ display: "flex", width: timelineW, position: "relative", zIndex: 1 }}>
                {months.map((m) => <div key={m.key} style={{ width: monthW, flexShrink: 0, padding: "0 8px", fontSize: 11, fontWeight: 600, color: T.ink1, display: "flex", alignItems: "center" }}>{m.label}</div>)}
              </div>
            </div>

            {rows.map((row) => (
              <div key={`${row.type}:${row.id}`} className="flex" style={{ height: GANTT_ROW_H, borderTop: row.type === "objective" ? `1px solid ${T.border2}` : "none" }}>
                <div style={{ position: "sticky", left: 0, zIndex: 2, width: GANTT_LABEL_W, flexShrink: 0, background: labelBg, borderRight: `1px solid ${T.border2}`, display: "flex", alignItems: "center", padding: "0 10px", minWidth: 0 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>{labelOf(row)}</div>
                </div>
                <div style={{ position: "relative", width: timelineW, flexShrink: 0, zIndex: 1 }}>{barOf(row)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {undated.length > 0 && (
        <Muted style={{ marginTop: 10 }}>
          Sem datas, fora do gráfico: {undated.map((o) => o.name).join(", ")}. Defina início e fim (ou prazo nos KRs) em Objetivos e KRs.
        </Muted>
      )}
      {editorNode}
    </ScreenShell>
  );
}

function ObjectiveGoal({ goal }) {
  const { T } = useTheme();
  return (
    <div className="flex items-center" style={{ gap: 6, marginTop: 6, fontSize: 12.5, color: T.ink0 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: ACCENT, textTransform: "uppercase", letterSpacing: 0.3 }}>Meta</span>
      <span>{goal}</span>
    </div>
  );
}

function AddLink({ label, onClick }) {
  const { canCreateCard } = useAuth();
  if (!canCreateCard) return null;
  return <button onClick={onClick} style={{ ...linkBtn, fontSize: 11.5, display: "inline-flex", alignItems: "center", gap: 3 }}><Plus size={12} /> {label}</button>;
}

/* ---- Oportunidades: árvore (KR → oportunidades → experimentos) e quadro ---- */

function ExperimentMeta({ x }) {
  const { T } = useTheme();
  const ice = iceScore(x);
  return (
    <span className="flex items-center" style={{ gap: 6, flexWrap: "wrap" }}>
      {ice !== null && <Badge bg="rgba(81,102,230,0.12)" color={ACCENT}>ICE {String(ice).replace(".", ",")}</Badge>}
      {x.outcome && <StatusBadge tone={x.outcome === "Validado" ? "done" : x.outcome === "Invalidado" ? "late" : null}>{x.outcome}</StatusBadge>}
      <DueBadge item={x} doneStatus="Concluído" />
      <CheckinBadge item={x} activeStatuses={["Rodando"]} />
      <WeeklySpark checkins={x.checkins} target={x.target} />
      {x.metric && <span style={{ fontSize: 11, color: T.ink2 }}>{x.metric}: {fmtNum(x.baseline, x.unit)} → {fmtNum(x.target, x.unit)}{isNum(x.result) ? ` (deu ${fmtNum(x.result, x.unit)})` : ""}</span>}
    </span>
  );
}

/* ---- Diagrama: a Opportunity Solution Tree desenhada de cima para baixo ---- */

const OST_COLOR = "#7c3aed";
// Árvore com linhas só em CSS: cada <li> desenha a metade da barra horizontal
// dos dois lados e cada <ul> filho, o traço vertical que desce do pai.
const OST_CSS = `
.ost ul { position: relative; display: flex; justify-content: center; margin: 0; padding: 24px 0 0; }
.ost > ul { padding-top: 0; min-width: max-content; }
.ost li { list-style: none; position: relative; display: flex; flex-direction: column; align-items: center; padding: 24px 8px 0; }
.ost > ul > li { padding-top: 0; }
.ost li::before, .ost li::after { content: ""; position: absolute; top: 0; right: 50%; width: 50%; height: 24px; border-top: 2px solid var(--ost-line); }
.ost li::after { right: auto; left: 50%; border-left: 2px solid var(--ost-line); }
.ost li:only-child::before, .ost li:only-child::after { display: none; }
.ost li:only-child { padding-top: 0; }
.ost li:first-child::before, .ost li:last-child::after { border: 0 none; }
.ost li:last-child::before { border-right: 2px solid var(--ost-line); border-radius: 0 8px 0 0; }
.ost li:first-child::after { border-radius: 8px 0 0 0; }
.ost ul ul::before { content: ""; position: absolute; top: 0; left: 50%; height: 24px; border-left: 2px solid var(--ost-line); }
.ost > ul > li::before, .ost > ul > li::after { display: none; }
`;

function OstNode({ level, title, sub, onClick, icon }) {
  const { T } = useTheme();
  return (
    <button onClick={onClick} className="pp-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, width: 168, padding: "8px 10px", borderRadius: 10, border: `1px solid ${T.border2}`, background: T.bg0, boxShadow: T.cardShadow, cursor: "pointer", textAlign: "center", fontFamily: "'Inter Tight', sans-serif" }}>
      <span className="flex items-center" style={{ gap: 4, fontSize: 10.5, fontWeight: 700, color: OST_COLOR, letterSpacing: 0.4, textTransform: "uppercase" }}>{icon}{level}</span>
      <span style={{ fontSize: 12.5, fontWeight: 500, color: T.ink0, lineHeight: 1.3 }}>{title}</span>
      {sub && <span style={{ fontSize: 11, color: T.ink2 }}>{sub}</span>}
    </button>
  );
}

function OstDiagram({ open }) {
  const { T } = useTheme();
  const { items } = usePlanning();
  const idx = usePlanIndex();
  const withOpps = items.keyResults.filter((k) => idx.oppsOfKr(k.id).length);
  const [krId, setKrId] = useState(() => (withOpps[0] || items.keyResults[0] || {}).id || "");
  const kr = idx.krById[krId] || withOpps[0] || items.keyResults[0];
  // Árvore mais larga que a tela: abre no meio, com o Outcome à vista.
  const scrollRef = useRef(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
  }, [kr && kr.id]);
  if (!kr) return <Muted>A árvore começa num Key Result. Cadastre um objetivo e seus KRs em Objetivos.</Muted>;

  const expNode = (x) => {
    const ice = iceScore(x);
    return <OstNode level="Experimento" title={x.name} sub={[x.status, ice !== null ? `ICE ${String(ice).replace(".", ",")}` : null, x.outcome || null].filter(Boolean).join(" · ")} icon={<FlaskConical size={11} />} onClick={() => open("experiments", x)} />;
  };
  const solNode = (sol) => {
    const exps = idx.experimentsOfSolution(sol.id);
    return (
      <>
        <OstNode level="Solução" title={sol.name} sub={sol.status} icon={<Puzzle size={11} />} onClick={() => open("solutions", sol)} />
        {exps.length > 0 && <ul>{exps.map((x) => <li key={x.id}>{expNode(x)}</li>)}</ul>}
      </>
    );
  };
  const oppNode = (o, depth) => {
    const kids = [
      ...(depth < 6 ? items.opportunities.filter((c) => c.parentId === o.id).map((c) => ({ key: c.id, node: oppNode(c, depth + 1) })) : []),
      ...idx.solutionsOfOpp(o.id).map((sol) => ({ key: sol.id, node: solNode(sol) })),
      ...idx.looseExperimentsOfOpp(o.id).map((x) => ({ key: x.id, node: expNode(x) })),
    ];
    return (
      <>
        <OstNode level="Oportunidade" title={o.name} sub={o.status} icon={<Lightbulb size={11} />} onClick={() => open("opportunities", o)} />
        {kids.length > 0 && <ul>{kids.map((k) => <li key={k.key}>{k.node}</li>)}</ul>}
      </>
    );
  };
  const roots = idx.oppsOfKr(kr.id).filter((o) => !o.parentId || !idx.oppById[o.parentId]);
  const pct = krProgress(kr);

  return (
    <div>
      <div className="flex items-center" style={{ gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: T.ink1 }}>Outcome (Key Result):</span>
        <select value={kr.id} onChange={(e) => setKrId(e.target.value)} style={fieldStyle(T)}>
          {items.keyResults.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
        </select>
        <AddLink label="Oportunidade" onClick={() => open("opportunities", null, { keyResultId: kr.id, parentId: "", status: "Aberta" })} />
      </div>
      <div ref={scrollRef} className="pp-scroll ost" style={{ ...cardStyle(T), overflowX: "auto", padding: "18px 12px 22px", "--ost-line": T.borderStrong }}>
        <style>{OST_CSS}</style>
        <ul>
          <li>
            <button onClick={() => open("keyResults", kr)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, border: "none", background: "transparent", cursor: "pointer", fontFamily: "'Inter Tight', sans-serif" }}>
              <span style={{ background: OST_COLOR, color: "#fff", borderRadius: 999, padding: "6px 16px", fontSize: 12, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase" }}>Outcome</span>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: T.ink0, maxWidth: 320, textAlign: "center" }}>{kr.name}</span>
              {pct !== null && <span style={{ fontSize: 11.5, color: T.ink1 }}>{fmtNum(kr.current, kr.unit)} de {fmtNum(kr.target, kr.unit)} · {pct}%</span>}
            </button>
            {roots.length > 0 && <ul>{roots.map((o) => <li key={o.id}>{oppNode(o, 0)}</li>)}</ul>}
          </li>
        </ul>
        {roots.length === 0 && <Muted style={{ textAlign: "center", marginTop: 14 }}>Nenhuma oportunidade ainda para este Key Result.</Muted>}
      </div>
      <Muted style={{ marginTop: 8 }}>Clique em qualquer caixa para editar. Soluções e experimentos novos entram pela aba Árvore ou pela edição da oportunidade.</Muted>
    </div>
  );
}

/* ---- Árvore por produto: Produto → Outcome (Key Result) → hipóteses ---- */

const OUTCOME_COLORS = ["#5166e6", "#d6409f", "#0f9fa8", "#c28a00", "#7c8a14", "#a35bd1"];
const NO_PRODUCT = "Sem produto";
// Áreas fixas da árvore; cada hipótese também aponta para um outcome (KR).
const OPP_TRACKS = ["UX", "Conteúdos", "Negócios"];
const TRACK_COLORS = { "UX": "#7c3aed", "Conteúdos": "#00955a", "Negócios": "#f54300" };
const NO_TRACK = "Sem área";

/** Produto em que o KR aparece na árvore: o do KR, senão o do objetivo, senão o dos épicos. */
function krTreeProduct(kr, idx) {
  const obj = idx.objectiveById[kr.objectiveId];
  return kr.product || (obj && obj.product) || idx.productsOfKr(kr)[0] || NO_PRODUCT;
}

function HypothesisCard({ opp, color, open, outcome }) {
  const { T } = useTheme();
  const { items } = usePlanning();
  const idx = usePlanIndex();
  const subs = items.opportunities.filter((o) => o.parentId === opp.id);
  const solutions = idx.solutionsOfOpp(opp.id);
  const loose = idx.looseExperimentsOfOpp(opp.id);
  const line = (key, icon, label, onClick) => (
    <button key={key} onClick={onClick} style={{ ...linkBtn, display: "flex", alignItems: "center", gap: 5, color: T.ink1, fontSize: 11.5, fontWeight: 400, whiteSpace: "normal", textAlign: "left" }}>
      {icon}<span>{label}</span>
    </button>
  );
  return (
    <div className="pp-card" onClick={() => open("opportunities", opp)} style={{ background: T.bg0, border: `1px solid ${T.border2}`, borderRadius: 8, boxShadow: T.cardShadow, padding: "10px 12px", cursor: "pointer" }}>
      <span style={{ display: "block", width: 22, height: 3, borderRadius: 2, background: color, marginBottom: 8 }} />
      <div style={{ fontSize: 13, fontWeight: 600, color: T.ink0, lineHeight: 1.3 }}>{opp.name}</div>
      {opp.description && <div style={{ fontSize: 11.5, color: T.ink1, lineHeight: 1.45, marginTop: 6, whiteSpace: "pre-line" }}>{opp.description}</div>}
      {opp.links && opp.links.length > 0 && (
        <div style={{ fontSize: 11, lineHeight: 1.5, marginTop: 6 }}>
          {opp.links.map((l, i) => (
            <span key={l.url}>
              {i > 0 && <span style={{ color: T.ink2 }}> · </span>}
              <a href={l.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} title={l.url} style={{ color, textDecoration: "none" }}>{l.label}</a>
            </span>
          ))}
        </div>
      )}
      {(subs.length > 0 || solutions.length > 0 || loose.length > 0) && (
        <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 8, paddingTop: 8, borderTop: `1px dashed ${T.border2}` }}>
          {subs.map((o) => line(o.id, <Lightbulb size={11} color={SOON_COLOR} />, o.name, () => open("opportunities", o)))}
          {solutions.map((sol) => line(sol.id, <Puzzle size={11} color={DONE_COLOR} />, `${sol.name}${idx.experimentsOfSolution(sol.id).length ? ` · ${idx.experimentsOfSolution(sol.id).length} exp.` : ""}`, () => open("solutions", sol)))}
          {loose.map((x) => line(x.id, <FlaskConical size={11} color={ACCENT} />, x.name, () => open("experiments", x)))}
        </div>
      )}
      <div className="flex items-center justify-between" onClick={(e) => e.stopPropagation()} style={{ gap: 8, marginTop: 8, flexWrap: "wrap" }}>
        <span className="flex items-center" style={{ gap: 6, minWidth: 0 }}>
          <StatusBadge tone={statusTone(opp.status)}>{opp.status}</StatusBadge>
          {outcome && <span title={`Outcome: ${outcome.name}`} style={{ ...ellipsis, maxWidth: 110, fontSize: 11, color: outcome.color, background: `${outcome.color}1a`, borderRadius: 999, padding: "2px 8px" }}>{outcome.name}</span>}
        </span>
        <span className="flex items-center" style={{ gap: 8 }}>
          <AddLink label="solução" onClick={() => open("solutions", null, { opportunityId: opp.id, status: "Ideia" })} />
          <AddLink label="experimento" onClick={() => open("experiments", null, { opportunityId: opp.id, solutionId: "", status: "Ideia", outcome: "" })} />
        </span>
      </div>
    </div>
  );
}

function ProductOppTree({ open }) {
  const { T, PRODUCT_STYLE } = useTheme();
  const { items, status } = usePlanning();
  const idx = usePlanIndex();
  const krs = items.keyResults.filter((k) => k.status !== "Cancelado");
  const groups = {};
  krs.forEach((k) => { (groups[krTreeProduct(k, idx)] ||= []).push(k); });
  const oppCount = (list) => list.reduce((n, k) => n + idx.oppsOfKr(k.id).length, 0);
  const products = Object.keys(groups).sort((a, b) => (oppCount(groups[b]) > 0) - (oppCount(groups[a]) > 0) || (a === NO_PRODUCT) - (b === NO_PRODUCT) || a.localeCompare(b));
  const [picked, setPicked] = useState(null);
  const product = picked && groups[picked] ? picked : products[0];
  const [view, setView] = useState("track"); // track (áreas fixas) | outcome
  const [outcomeId, setOutcomeId] = useState("");
  const scrollRef = useRef(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
  }, [product, outcomeId, view]);
  if (!product && status === "loading") return <Muted>Carregando…</Muted>;
  if (!product) return <Muted>A árvore começa num Key Result com produto. Cadastre um objetivo e seus KRs em Objetivos.</Muted>;

  const all = groups[product];
  const colorOf = (kr) => OUTCOME_COLORS[all.indexOf(kr) % OUTCOME_COLORS.length];
  const focused = all.find((k) => k.id === outcomeId);
  const visibleKrs = focused ? [focused] : all;
  const rootsOf = (kr) => idx.oppsOfKr(kr.id).filter((o) => !o.parentId || !idx.oppById[o.parentId]);
  const roots = visibleKrs.flatMap(rootsOf);
  const style = PRODUCT_STYLE[product];
  const rootColor = product === NO_PRODUCT ? T.ink2 : style.primary;
  const total = oppCount(all);

  // Colunas: áreas fixas (com o outcome em cada cartão) ou um outcome por coluna.
  const columns = view === "track"
    ? [
        ...OPP_TRACKS.map((t) => ({ key: t, label: t, color: TRACK_COLORS[t], opps: roots.filter((o) => o.track === t), seed: { track: t } })),
        ...(roots.some((o) => !OPP_TRACKS.includes(o.track)) ? [{ key: NO_TRACK, label: NO_TRACK, color: T.ink2, opps: roots.filter((o) => !OPP_TRACKS.includes(o.track)), seed: { track: "" } }] : []),
      ]
    : visibleKrs.map((kr) => {
        const pct = krProgress(kr);
        return { key: kr.id, label: `${kr.name}${pct !== null ? ` · ${pct}%` : ""}`, color: colorOf(kr), opps: rootsOf(kr), kr, seed: { keyResultId: kr.id } };
      });
  const newOpp = (seed) => open("opportunities", null, { keyResultId: (focused || all[0]).id, track: "", ...seed, parentId: "", status: "Aberta" });
  const outcomeTag = (o) => {
    const kr = idx.krById[o.keyResultId];
    return view === "track" && !focused && kr ? { name: kr.name, color: colorOf(kr) } : null;
  };
  const pill = (active, c) => ({ ...btnStyle(T), padding: "4px 10px", borderRadius: 999, background: active ? `${c}1f` : T.bg1, color: active ? c : T.ink1, borderColor: active ? c : T.border2 });

  return (
    <div>
      <div className="flex items-center" style={{ gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
        {products.map((p) => {
          const on = p === product;
          const c = p === NO_PRODUCT ? T.ink2 : PRODUCT_STYLE[p].primary;
          return (
            <button key={p} onClick={() => { setPicked(p); setOutcomeId(""); }} style={{ ...btnStyle(T), gap: 6, background: on ? `${c}1f` : T.bg1, color: on ? T.ink0 : T.ink1, borderColor: on ? c : T.border2 }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: c }} />{p}
              <span style={{ fontSize: 11, color: T.ink2 }}>{oppCount(groups[p])}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center" style={{ gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: T.ink1, marginRight: 2 }}>Ver por:</span>
        <button onClick={() => setView("track")} style={pill(view === "track", ACCENT)}>Área</button>
        <button onClick={() => setView("outcome")} style={pill(view === "outcome", ACCENT)}>Outcome</button>
        <span style={{ width: 1, height: 18, background: T.border2, margin: "0 6px" }} />
        <span style={{ fontSize: 12, color: T.ink1, marginRight: 2 }}>Outcome:</span>
        {[{ id: "", name: "Todos" }, ...all].map((k) => (
          <button key={k.id || "all"} onClick={() => setOutcomeId(k.id)} style={pill(k.id === (focused ? focused.id : ""), k.id ? colorOf(k) : ACCENT)}>
            {k.name}{k.id && <span style={{ fontSize: 11, color: T.ink2 }}>{idx.oppsOfKr(k.id).length}</span>}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12, color: T.ink2, marginBottom: 6 }}>Árvore {product}{focused ? ` · ${focused.name}` : ""}</div>
      <div ref={scrollRef} className="pp-scroll ost" style={{ ...cardStyle(T), overflowX: "auto", padding: "18px 12px 22px", "--ost-line": T.borderStrong }}>
        <style>{OST_CSS}</style>
        <ul>
          <li>
            <div style={{ background: rootColor, color: "#fff", borderRadius: 10, padding: "10px 22px", textAlign: "center", boxShadow: T.cardShadow }}>
              <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 0.3 }}>{product}</div>
              <div style={{ fontSize: 11, opacity: 0.85 }}>{all.length} outcome{all.length === 1 ? "" : "s"} · {total} hipótese{total === 1 ? "" : "s"}</div>
            </div>
            {view === "outcome" && focused ? (
              // Um outcome só: cada hipótese vira um galho da árvore.
              <ul>
                <li>
                  <button onClick={() => open("keyResults", focused)} title="Editar Key Result" style={{ maxWidth: 260, border: "none", borderRadius: 999, padding: "5px 14px", background: `${colorOf(focused)}1f`, color: colorOf(focused), fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "'Inter Tight', sans-serif" }}>{columns[0].label}</button>
                  {columns[0].opps.length > 0 && <ul>{columns[0].opps.map((o) => <li key={o.id}><div style={{ width: 260 }}><HypothesisCard opp={o} color={colorOf(focused)} open={open} /></div></li>)}</ul>}
                  <div style={{ marginTop: 14, textAlign: "center" }}>
                    {columns[0].opps.length === 0 && <Muted>Nenhuma hipótese ainda.</Muted>}
                    <AddLink label="oportunidade" onClick={() => newOpp(columns[0].seed)} />
                  </div>
                </li>
              </ul>
            ) : (
              <ul>
                {columns.map((col) => (
                  <li key={col.key}>
                    <button onClick={col.kr ? () => open("keyResults", col.kr) : undefined} title={col.kr ? "Editar Key Result" : undefined} style={{ maxWidth: 260, border: "none", borderRadius: 999, padding: "5px 14px", background: `${col.color}1f`, color: col.color, fontSize: 12.5, fontWeight: 600, cursor: col.kr ? "pointer" : "default", fontFamily: "'Inter Tight', sans-serif" }}>
                      {col.label}
                    </button>
                    <span style={{ width: 2, height: 14, background: T.borderStrong }} />
                    <div style={{ width: 280, display: "flex", flexDirection: "column", gap: 10, padding: 10, border: `1px dashed ${col.color}80`, borderRadius: 10, background: T.bg1 }}>
                      {col.opps.map((o) => <HypothesisCard key={o.id} opp={o} color={col.color} open={open} outcome={outcomeTag(o)} />)}
                      {col.opps.length === 0 && <Muted style={{ textAlign: "center" }}>Nenhuma hipótese ainda.</Muted>}
                      <div style={{ textAlign: "center" }}>
                        <AddLink label="oportunidade" onClick={() => newOpp(col.seed)} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </li>
        </ul>
      </div>
      <Muted style={{ marginTop: 8 }}>Por área: UX, Conteúdos e Negócios fixas, com o outcome de cada hipótese no cartão. Por outcome: uma coluna por Key Result; escolha um para ver a árvore só dele.</Muted>
    </div>
  );
}

function OpportunitiesScreen() {
  const { T } = useTheme();
  const { items, status } = usePlanning();
  const idx = usePlanIndex();
  const [tab, setTab] = useState("tree");
  const [open, editorNode] = useEditor();
  if (status === "error") return <PlanningLoadError />;

  const tabBtn = (key, label) => (
    <button key={key} onClick={() => setTab(key)} style={{ ...btnStyle(T), background: tab === key ? "rgba(81,102,230,0.12)" : T.bg1, color: tab === key ? ACCENT : T.ink1, borderColor: tab === key ? "transparent" : T.border2 }}>{label}</button>
  );
  const byIce = (a, b) => (iceScore(b) ?? -1) - (iceScore(a) ?? -1);

  return (
    <ScreenShell>
      <PageTitle title="Oportunidades" sub="Árvore por produto: produto → outcome (Key Result) → hipóteses, soluções e experimentos de growth">
        {tabBtn("tree", "Árvore")}
        {tabBtn("diagram", "Diagrama")}
        {tabBtn("board", "Experimentos")}
        <NewButton
          label="Experimento" disabled={!items.opportunities.length} title={items.opportunities.length ? "" : "Crie uma oportunidade antes"}
          onClick={() => open("experiments", null, { status: "Ideia", outcome: "" })}
        />
      </PageTitle>

      {tab === "tree" ? (
        <ProductOppTree open={open} />
      ) : tab === "diagram" ? (
        <OstDiagram open={open} />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "start" }}>
          {EXPERIMENT_STATUSES.map((s) => {
            const col = items.experiments.filter((x) => x.status === s).sort(byIce);
            return (
              <div key={s} style={{ background: T.bg1, borderRadius: 10, padding: 10, minHeight: 120 }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: T.ink0 }}>{s}</span>
                  <span style={{ fontSize: 11, color: T.ink2 }}>{col.length}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {col.map((x) => {
                    const epic = x.epicKey && idx.epicByKey[x.epicKey];
                    return (
                      <div key={x.id} onClick={() => open("experiments", x)} style={{ ...cardStyle(T), padding: 10, cursor: "pointer" }}>
                        <div style={{ fontSize: 12.5, fontWeight: 500, color: T.ink0 }}>{x.name}</div>
                        <div style={{ ...ellipsis, fontSize: 11, color: T.ink2, margin: "2px 0 6px" }}>{idx.oppById[x.opportunityId] ? idx.oppById[x.opportunityId].name : "—"}</div>
                        <ExperimentMeta x={x} />
                        {epic && <div style={{ marginTop: 6 }}><EpicLine epic={epic} /></div>}
                      </div>
                    );
                  })}
                  {col.length === 0 && <Muted>Vazio.</Muted>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {editorNode}
    </ScreenShell>
  );
}

/* ---- Épicos: o que vem do Jira, com a iniciativa, o KR e a feature ---- */

// Ordem do fluxo no Jira; status novos entram no fim, em ordem alfabética.
const EPIC_STATUS_ORDER = ["Rascunho", "Backlog", "Produto", "Em design", "[UX] Em andamento", "Em refinamento Técnico", "Pronto P/ DEV", "Em DEV", "Em rollout", "Done"];
/** Status do workflow de épico do Jira para onde dá para arrastar (cancelar e arquivar ficam em Excluir). */
const EPIC_FLOW_STATUSES = ["Backlog", "Produto", "[UX] Em andamento", "Em refinamento Técnico", "Pronto P/ DEV", "Em DEV", "Em rollout", "Done"];

function EpicsScreen() {
  const { T, PRODUCT_STYLE } = useTheme();
  const {
    epics: sheetEpics, lastSync, customEpicsShown: customEpics, positions, roadmapWeeks, jiraConfigured,
    addEpic, saveDrawer: saveDrawerShared, deleteEpic: deleteEpicShared, moveEpicStatus,
  } = useData();
  const { canCreateCard, ownsCard } = useAuth();
  const { items: planItems } = usePlanning();
  const features = useRoadmapFeatures();
  const krLink = useEpicKrLink();
  const { moveComments } = useCardComments();
  // Rascunhos criados aqui ou no Roadmap aparecem junto (coluna "Rascunho").
  const epics = useMemo(() => mergeCustomEpics(sheetEpics, customEpics), [sheetEpics, customEpics]);
  const idx = usePlanIndex();
  const [q, setQ] = useState("");
  const [product, setProduct] = useState("all");
  const [status, setStatus] = useState("all");
  const [initiative, setInitiative] = useState("all");
  const [openKey, setOpenKey] = useState(null);
  const [view, setView] = useState("board"); // board | table
  // Arrastar o card entre colunas muda o status no Jira (a transição do workflow).
  const [dragKey, setDragKey] = useState(null);
  const [overStatus, setOverStatus] = useState(null);
  const [movingKey, setMovingKey] = useState(null);
  const [moveError, setMoveError] = useState(null);

  const statuses = useMemo(() => [...new Set(epics.map((e) => e.status).filter(Boolean))].sort(), [epics]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return epics
      .filter((e) => (product === "all" || e.project === product) && (status === "all" || e.status === status))
      .filter((e) => {
        const kr = idx.krByEpic[e.key];
        return initiative === "all" || (initiative === "none" ? !kr : kr && kr.id === initiative);
      })
      .filter((e) => !needle || `${e.key} ${e.summary} ${e.assignee || ""}`.toLowerCase().includes(needle))
      .sort((a, b) => (parseBRDate(b.created) || 0) - (parseBRDate(a.created) || 0));
  }, [epics, q, product, status, initiative, idx]);

  const openBase = openKey ? epics.find((e) => e.key === openKey) : null;
  const openEpic = openBase ? { ...openBase, ...(positions[openBase.key] || { roadmapLane: null, startWeek: null, durationWeeks: 2 }) } : null;
  const newEpic = () => { const key = addEpic(); if (key) setOpenKey(key); };
  // Mesmo comportamento do Roadmap: a feature do épico acompanha a chave nova
  // (rascunho que vira épico no Jira) e solta o épico cancelado.
  const saveEpic = async (key, patch) => {
    const feat = features.initiativeByEpicKey[key];
    const r = await saveDrawerShared(key, patch);
    if (!r.ok) return r;
    if (r.newKey) await moveComments(key, r.newKey);
    if (r.newKey && feat) await features.updateInitiative(feat.id, { epicKeys: feat.epicKeys.map((k) => (k === key ? r.newKey : k)) });
    if (r.newKey) await krLink.rekeyEpic(key, r.newKey);
    setOpenKey(null);
    return r;
  };
  const removeEpic = async (key) => {
    if (!key.startsWith("NOVO-") && !window.confirm(`Cancelar ${key} no Jira?\n\nO épico vai para o status Cancelado. As histórias dele não são alteradas, e dá para reabri-lo no Jira depois.`)) {
      return { ok: false, aborted: true };
    }
    const feat = features.initiativeByEpicKey[key];
    const r = await deleteEpicShared(key);
    if (!r.ok) return r;
    if (feat) await features.updateInitiative(feat.id, { epicKeys: feat.epicKeys.filter((k) => k !== key) });
    await krLink.unlinkEpic(key);
    setOpenKey(null);
    return r;
  };
  const cols = "90px minmax(200px, 1fr) 105px 140px 120px 180px 130px";
  const canMoveAny = canCreateCard && jiraConfigured === true;
  const columns = useMemo(() => {
    const present = [...new Set(rows.map((e) => e.status || "Sem status"))];
    // Com permissão, o quadro mostra todo o fluxo (também as colunas vazias) para dar onde soltar.
    const shown = canMoveAny && status === "all" ? [...new Set([...present, ...EPIC_FLOW_STATUSES])] : present;
    return [...EPIC_STATUS_ORDER.filter((s) => shown.includes(s)), ...shown.filter((s) => !EPIC_STATUS_ORDER.includes(s)).sort()];
  }, [rows, canMoveAny, status]);
  const canMove = (e) => canMoveAny && ownsCard(e) && !e.key.startsWith("NOVO-");
  const isDropTarget = (s) => s !== "Rascunho" && s !== "Sem status";
  const dropOn = async (s) => {
    const key = dragKey;
    setDragKey(null);
    setOverStatus(null);
    if (!key || !isDropTarget(s)) return;
    setMoveError(null);
    setMovingKey(key);
    const r = await moveEpicStatus(key, s);
    setMovingKey(null);
    if (!r.ok && r.message) setMoveError(r.message);
  };
  const viewBtn = (key, label) => (
    <button key={key} onClick={() => setView(key)} style={{ ...btnStyle(T), background: view === key ? "rgba(81,102,230,0.12)" : T.bg1, color: view === key ? ACCENT : T.ink1, borderColor: view === key ? "transparent" : T.border2 }}>{label}</button>
  );

  return (
    <ScreenShell>
      <PageTitle title="Épicos" sub={`${rows.length} de ${epics.length} épicos do Jira${lastSync ? ` · Jira de ${fmtSyncTime(lastSync)}` : ""}`}>
        {canCreateCard && <button onClick={newEpic} style={btnStyle(T, true)}><Plus size={13} /> Novo épico</button>}
        {viewBtn("board", "Quadro")}
        {viewBtn("table", "Tabela")}
        <input placeholder="Buscar chave, título ou responsável" value={q} onChange={(e) => setQ(e.target.value)} style={{ ...fieldStyle(T), width: 240 }} />
        <ProductFilter value={product} onChange={setProduct} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={fieldStyle(T)}>
          <option value="all">Todos os status</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={initiative} onChange={(e) => setInitiative(e.target.value)} style={fieldStyle(T)}>
          <option value="all">Todos os Key Results</option>
          <option value="none">Sem Key Result</option>
          {planItems.keyResults.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
        </select>
      </PageTitle>

      {moveError && (
        <p role="alert" style={{ margin: "0 0 10px", fontSize: 12, color: LATE_COLOR }}>
          {moveError}{" "}
          <button onClick={() => setMoveError(null)} style={{ ...linkBtn, color: T.ink1, fontSize: 12 }}>fechar</button>
        </p>
      )}
      {view === "board" ? (
        <div className="pp-scroll" style={{ display: "flex", gap: 10, overflowX: "auto", alignItems: "flex-start", paddingBottom: 8 }}>
          {columns.map((s) => {
            const col = rows.filter((e) => (e.status || "Sem status") === s);
            const sample = col[0];
            const dot = sample && isEpicDone(sample) ? DONE_COLOR : sample && epicBucket(sample) === "doing" ? ACCENT : T.borderStrong;
            return (
              <div
                key={s}
                onDragOver={(ev) => { if (dragKey && isDropTarget(s)) { ev.preventDefault(); if (overStatus !== s) setOverStatus(s); } }}
                onDragLeave={() => setOverStatus((cur) => (cur === s ? null : cur))}
                onDrop={(ev) => { ev.preventDefault(); dropOn(s); }}
                style={{ flex: "0 0 264px", background: T.bg1, borderRadius: 10, padding: 10, outline: overStatus === s ? `2px dashed ${ACCENT}` : "none", outlineOffset: -2 }}
              >
                <div className="flex items-center justify-between" style={{ marginBottom: 8, padding: "0 2px" }}>
                  <span className="flex items-center" style={{ gap: 6, fontSize: 12.5, fontWeight: 600, color: T.ink0 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: dot }} />{s}
                  </span>
                  <span style={{ fontSize: 11, color: T.ink2 }}>{col.length}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {col.map((e) => {
                    const style = PRODUCT_STYLE[e.project];
                    const init = idx.krByEpic[e.key];
                    const feats = idx.featuresByEpic[e.key];
                    return (
                      <div
                        key={e.key} onClick={() => setOpenKey(e.key)} className="pp-card"
                        draggable={canMove(e) && movingKey !== e.key}
                        onDragStart={(ev) => { setDragKey(e.key); ev.dataTransfer.effectAllowed = "move"; }}
                        onDragEnd={() => { setDragKey(null); setOverStatus(null); }}
                        title={canMove(e) ? "Arraste para outra coluna para mudar o status no Jira" : undefined}
                        style={{ ...cardStyle(T), padding: 10, cursor: canMove(e) ? "grab" : "pointer", opacity: movingKey === e.key ? 0.5 : 1 }}
                      >
                        <div className="flex items-center justify-between" style={{ gap: 6, marginBottom: 4 }}>
                          <a href={`${JIRA_BROWSE}${e.key}`} target="_blank" rel="noreferrer" onClick={(ev) => ev.stopPropagation()} title="Abrir no Jira" style={{ color: ACCENT, textDecoration: "none", fontWeight: 500, fontSize: 12 }}>{e.key}</a>
                          {style ? <Badge bg={style.subtle} color={style.text}>{e.project}</Badge> : <span style={{ fontSize: 11, color: T.ink2 }}>{e.project || ""}</span>}
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 500, color: T.ink0, lineHeight: 1.35, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }} title={e.summary}>{e.summary}</div>
                        {(idx.issuesByEpic[e.key] || []).length > 0 && (
                          <div style={{ marginTop: 8 }}><IssueBuckets issues={idx.issuesByEpic[e.key]} /></div>
                        )}
                        {(init || feats) && (
                          <div style={{ ...ellipsis, fontSize: 11, color: T.ink2, marginTop: 6 }}>
                            {[init && init.name, feats && feats.map((f) => f.name).join(", ")].filter(Boolean).join(" · ")}
                          </div>
                        )}
                        <div className="flex items-center" style={{ gap: 6, marginTop: 8 }}>
                          <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: 999, background: T.bg2, color: T.ink1, fontSize: 8.5, fontWeight: 700, textTransform: "uppercase", flexShrink: 0 }}>{e.assignee ? initials(e.assignee) : "—"}</span>
                          <span style={{ ...ellipsis, fontSize: 11, color: e.assignee ? T.ink1 : T.ink2 }}>{e.assignee ? shortName(e.assignee) : "sem responsável"}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {columns.length === 0 && <Muted>Nenhum épico com esses filtros.</Muted>}
        </div>
      ) : (
      <div style={{ minWidth: 1040, border: `1px solid ${T.border2}`, borderRadius: 10, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: cols, gap: 12, padding: "8px 12px", background: T.bg1, fontSize: 11.5, fontWeight: 500, color: T.ink2 }}>
          <span>Chave</span><span>Título</span><span>Produto</span><span>Status</span><span>Responsável</span><span>Key Result</span><span>Feature</span>
        </div>
        {rows.map((e) => {
          const style = PRODUCT_STYLE[e.project];
          const kr = idx.krByEpic[e.key];
          const feats = idx.featuresByEpic[e.key];
          return (
            <div key={e.key} className="pp-card" onClick={() => setOpenKey(e.key)} style={{ display: "grid", gridTemplateColumns: cols, gap: 12, padding: "9px 12px", alignItems: "center", fontSize: 12.5, color: T.ink0, borderTop: `1px solid ${T.border2}`, cursor: "pointer" }}>
              <a href={`${JIRA_BROWSE}${e.key}`} target="_blank" rel="noreferrer" onClick={(ev) => ev.stopPropagation()} title="Abrir no Jira" style={{ color: ACCENT, textDecoration: "none", fontWeight: 500 }}>{e.key}</a>
              <span style={ellipsis} title={e.summary}>{e.summary}</span>
              <span>{style ? <Badge bg={style.subtle} color={style.text}>{e.project}</Badge> : <span style={{ color: T.ink2 }}>{e.project || "—"}</span>}</span>
              <span><EpicStatus epic={e} /></span>
              <span style={{ ...ellipsis, color: T.ink1 }}>{e.assignee || "—"}</span>
              <span style={{ ...ellipsis, color: kr ? T.ink0 : T.ink2 }}>{kr ? kr.name : "—"}</span>
              <span style={{ ...ellipsis, color: T.ink1 }}>{feats ? feats.map((f) => f.name).join(", ") : "—"}</span>
            </div>
          );
        })}
        {rows.length === 0 && <div style={{ padding: 16, fontSize: 12.5, color: T.ink2 }}>Nenhum épico com esses filtros.</div>}
      </div>
      )}

      {openEpic && <EpicDrawer epic={openEpic} weeks={roadmapWeeks} onClose={() => setOpenKey(null)} onSave={saveEpic} onDelete={removeEpic} canEdit={ownsCard(openEpic)} jiraConfigured={jiraConfigured === true} />}
    </ScreenShell>
  );
}

/* ---- Produtos (do Jira) e as features de cada um ---- */

function ProductsScreen() {
  const { T, PRODUCT_STYLE } = useTheme();
  const { epics, tasks } = useData();
  const products = useProducts();
  const { items, status } = usePlanning();
  const idx = usePlanIndex();
  const [open, editorNode] = useEditor();
  if (status === "error") return <PlanningLoadError />;

  // Features de um produto que sumiu dos épicos continuam aparecendo, no fim.
  const extra = [...new Set(items.features.map((f) => f.product))].filter((p) => !products.includes(p)).sort();

  return (
    <ScreenShell>
      <PageTitle title="Produtos e features" sub="Produtos vêm do Jira; features são as partes de cada produto, com os épicos que as constroem">
        <NewButton label="Feature" disabled={!products.length} onClick={() => open("features", null, { product: products[0], status: "Ativa", epicKeys: [] })} />
      </PageTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {[...products, ...extra].map((p) => {
          const style = PRODUCT_STYLE[p];
          const feats = items.features.filter((f) => f.product === p);
          const productEpics = epics.filter((e) => e.project === p);
          return (
            <div key={p}>
              <div className="flex items-center justify-between" style={{ marginBottom: 10, gap: 8 }}>
                <div className="flex items-center" style={{ gap: 10, minWidth: 0 }}>
                  <Package size={16} color={style ? style.primary : T.ink1} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: T.ink0 }}>{p}</span>
                  <span style={{ fontSize: 11.5, color: T.ink2 }}>{feats.length} {feats.length === 1 ? "feature" : "features"}</span>
                  <div style={{ width: 240 }}><IssueBuckets issues={(tasks || []).filter((t) => t.project === p)} /></div>
                </div>
                <AddLink label="Feature" onClick={() => open("features", null, { product: p, status: "Ativa", epicKeys: [] })} />
              </div>
              {feats.length === 0 ? <Muted>Nenhuma feature cadastrada.</Muted> : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 12 }}>
                  {feats.map((f) => {
                    const fEpics = idx.epicsOf(f.epicKeys);
                    return (
                      <div key={f.id} style={cardStyle(T)}>
                        <div className="flex items-center justify-between" style={{ gap: 8, marginBottom: 8 }}>
                          <button onClick={() => open("features", f)} style={{ ...linkBtn, ...ellipsis, color: T.ink0, fontSize: 14, fontWeight: 600 }}>{f.name}</button>
                          <StatusBadge tone={f.status === "Ativa" ? "done" : f.status === "Em construção" ? "active" : null}>{f.status}</StatusBadge>
                        </div>
                        {f.description && <Muted style={{ marginBottom: 8 }}>{f.description}</Muted>}
                        <IssueBuckets issues={idx.issuesOf(f.epicKeys)} />
                        <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                          {fEpics.map((e) => <EpicLine key={e.key} epic={e} />)}
                        </div>
                        <IssueAnalysis issues={idx.issuesOf(f.epicKeys)} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {editorNode}
    </ScreenShell>
  );
}

/* =====================================================================
   PROJETOS (workspaces) — cada um com os próprios dados; ver lib/workspace.js
   ===================================================================== */

const WORKSPACE_COLORS = ["#5166e6", "#00955a", "#ad54ff", "#f54300", "#e5484d", "#0f9fa8", "#c28a00", "#d6409f", "#8b8b8d"];
const DEFAULT_WORKSPACE = { id: DEFAULT_WS, name: "STLFLIX", initials: "S", color: "#00955a" };

const WorkspacesCtx = createContext(null);
function useWorkspaces() { return useContext(WorkspacesCtx); }

function WorkspacesProvider({ children }) {
  const currentId = currentWorkspaceId();
  const [list, setList] = useState([DEFAULT_WORKSPACE]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/workspaces", { credentials: "same-origin" });
        const data = await res.json().catch(() => []);
        if (!res.ok) throw new Error((data && data.message) || `HTTP ${res.status}`);
        if (!alive) return;
        setList(data);
        // Cookie de um projeto que não existe mais: o servidor já usa o padrão; o navegador acompanha.
        if (currentId !== DEFAULT_WS && !data.some((w) => w.id === currentId)) switchWorkspace(DEFAULT_WS);
      } catch (e) {
        if (alive) setError(e.message);
      }
    })();
    return () => { alive = false; };
  }, [currentId]);

  const send = useCallback(async (method, body) => {
    try {
      const res = await fetch("/api/workspaces", { method, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      return res.ok ? { ok: true, data } : { ok: false, message: data.message || `Erro ${res.status}` };
    } catch (e) {
      return { ok: false, message: "Sem conexão com o servidor" };
    }
  }, []);

  const create = useCallback(async (fields) => {
    const r = await send("POST", fields);
    if (r.ok) switchWorkspace(r.data.id); // abre o projeto novo
    return r;
  }, [send]);

  const update = useCallback(async (id, fields) => {
    const r = await send("PATCH", { id, ...fields });
    if (r.ok) setList((prev) => prev.map((w) => (w.id === id ? { ...w, ...r.data } : w)));
    return r;
  }, [send]);

  const current = list.find((w) => w.id === currentId) || (currentId === DEFAULT_WS ? DEFAULT_WORKSPACE : null);
  const value = useMemo(() => ({ list, current, currentId, error, create, update }), [list, current, currentId, error, create, update]);
  return <WorkspacesCtx.Provider value={value}>{children}</WorkspacesCtx.Provider>;
}

function WorkspaceAvatar({ ws, size = 28 }) {
  const color = ws.color || "#8b8b8d";
  return (
    <span aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: size, height: size, flexShrink: 0, borderRadius: 8, background: `${color}26`, color, fontSize: size > 30 ? 15 : 12, fontWeight: 700, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {ws.initials || "?"}
    </span>
  );
}

function WorkspaceSwitcher({ collapsed }) {
  const { T } = useTheme();
  const { role } = useAuth();
  const { list, current, currentId } = useWorkspaces();
  const [open, setOpen] = useState(false);
  const [editor, setEditor] = useState(null); // { mode: "new" } | { mode: "edit", ws }
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef(null);
  const btnRef = useRef(null);
  // A sidebar corta o que passa da largura dela: o menu abre em posição fixa, colado no botão.
  const toggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + 6, left: r.left });
    }
    setOpen((o) => !o);
  };
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const ws = current || { id: currentId, name: "Projeto", initials: "?", color: T.ink2 };
  const item = { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: "transparent", color: T.ink0, fontSize: 13.5, fontFamily: "'Inter Tight', sans-serif", textAlign: "left" };

  return (
    <div ref={ref} style={{ position: "relative", flex: collapsed ? "none" : 1, minWidth: 0 }}>
      <button
        ref={btnRef} onClick={toggle} title={collapsed ? `${ws.name} — trocar de projeto` : "Trocar de projeto"} aria-haspopup="listbox" aria-expanded={open}
        style={{ display: "flex", alignItems: "center", gap: 8, width: collapsed ? "auto" : "100%", padding: collapsed ? 0 : "6px 8px", border: collapsed ? "none" : `1px solid ${T.border2}`, borderRadius: 10, background: collapsed ? "transparent" : T.bg0, cursor: "pointer", color: T.ink0, fontFamily: "'Inter Tight', sans-serif" }}
      >
        <WorkspaceAvatar ws={ws} />
        {!collapsed && (
          <>
            <span style={{ ...ellipsis, flex: 1, textAlign: "left", fontSize: 13.5, fontWeight: 600 }}>{ws.name}</span>
            <ChevronDown size={14} color={T.ink2} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
          </>
        )}
      </button>
      {open && (
        <div role="listbox" style={{ position: "fixed", top: pos.top, left: pos.left, width: 248, zIndex: 70, background: T.bg0, border: `1px solid ${T.border2}`, borderRadius: 12, boxShadow: "0 10px 30px rgba(0,0,0,0.16)", padding: 6 }}>
          {list.map((w) => {
            const active = w.id === currentId;
            return (
              <button key={w.id} role="option" aria-selected={active} onClick={() => { setOpen(false); if (!active) switchWorkspace(w.id); }} style={{ ...item, background: active ? "rgba(81,102,230,0.10)" : "transparent" }}>
                <WorkspaceAvatar ws={w} />
                <span style={{ ...ellipsis, flex: 1 }}>{w.name}</span>
                {active && <Check size={15} color={ACCENT} />}
              </button>
            );
          })}
          {role === "super" && (
            <>
              <div style={{ height: 1, background: T.border2, margin: "6px 4px" }} />
              <button onClick={() => { setOpen(false); setEditor({ mode: "edit", ws }); }} style={{ ...item, color: T.ink1, fontSize: 12.5 }}><Settings size={14} /> Editar projeto atual</button>
              <button onClick={() => { setOpen(false); setEditor({ mode: "new" }); }} style={{ ...item, color: T.ink1, fontSize: 12.5 }}><Plus size={14} /> Novo projeto</button>
            </>
          )}
        </div>
      )}
      {editor && <WorkspaceEditor editor={editor} onClose={() => setEditor(null)} />}
    </div>
  );
}

function WorkspaceEditor({ editor, onClose }) {
  const { T } = useTheme();
  const { create, update } = useWorkspaces();
  const editing = editor.mode === "edit";
  const base = editing ? editor.ws : { name: "", initials: "", color: WORKSPACE_COLORS[0] };
  const [name, setName] = useState(base.name);
  const [initials, setInitials] = useState(base.initials);
  const [color, setColor] = useState(base.color);
  const [jiraProjects, setJiraProjects] = useState(base.jiraProjects || []);
  const [modules, setModules] = useState(base.modules && base.modules.length ? base.modules : SIDEBAR_GROUPS.map((g) => g.id));
  const [extra, setExtra] = useState("");
  // Projetos do Jira conhecidos, mais os que a planilha já trouxe e os já marcados.
  const { allProjects } = useData();
  const projectOptions = [...new Set([...JIRA_PROJECTS, ...allProjects, ...jiraProjects])].filter((p, i, list) => list.findIndex((x) => normProject(x) === normProject(p)) === i);
  const hasProject = (p) => jiraProjects.some((x) => normProject(x) === normProject(p));
  const toggleProject = (p) => setJiraProjects((list) => (hasProject(p) ? list.filter((x) => normProject(x) !== normProject(p)) : [...list, p]));
  const addExtra = () => { const v = extra.trim(); if (v && !hasProject(v)) setJiraProjects((list) => [...list, v]); setExtra(""); };
  const toggleModule = (id) => setModules((list) => (list.includes(id) ? (list.length > 1 ? list.filter((m) => m !== id) : list) : [...list, id]));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const preview = { name: name || "Projeto", initials: initials || (name.trim()[0] || "P").toUpperCase(), color };
  const st = { ...fieldStyle(T), width: "100%", boxSizing: "border-box" };

  const save = async () => {
    if (!name.trim()) { setError("Dê um nome ao projeto."); return; }
    setBusy(true);
    const fields = { name, color, jiraProjects, modules, ...(initials.trim() ? { initials } : {}) };
    const r = editing ? await update(base.id, fields) : await create(fields);
    setBusy(false);
    if (r.ok) onClose(); else setError(r.message || "Não foi possível salvar.");
  };

  return (
    <SideDrawer title={editing ? "Editar projeto" : "Novo projeto"} onClose={onClose}>
      <div className="flex items-center" style={{ gap: 12, marginBottom: 18 }}>
        <WorkspaceAvatar ws={preview} size={44} />
        <span style={{ fontSize: 15, fontWeight: 600, color: T.ink0 }}>{preview.name}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 11.5, fontWeight: 500, color: T.ink1 }}>Nome</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: STL Seller" maxLength={60} style={st} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 11.5, fontWeight: 500, color: T.ink1 }}>Sigla</span>
          <input value={initials} onChange={(e) => setInitials(e.target.value.toUpperCase())} placeholder="Até 3 letras" maxLength={3} style={{ ...st, width: 120 }} />
        </label>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 11.5, fontWeight: 500, color: T.ink1 }}>Cor</span>
          <div className="flex flex-wrap" style={{ gap: 8 }}>
            {WORKSPACE_COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)} title={c} aria-label={`Cor ${c}`} aria-pressed={color === c}
                style={{ width: 26, height: 26, borderRadius: 999, background: c, cursor: "pointer", border: color === c ? `2px solid ${T.ink0}` : "2px solid transparent", boxShadow: color === c ? `0 0 0 2px ${T.bg0} inset` : "none" }} />
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 11.5, fontWeight: 500, color: T.ink1 }}>Projetos do Jira</span>
          <div className="flex flex-wrap" style={{ gap: 6 }}>
            {projectOptions.map((p) => {
              const on = hasProject(p);
              return (
                <button key={p} onClick={() => toggleProject(p)} aria-pressed={on}
                  style={{ ...btnStyle(T), padding: "4px 10px", borderRadius: 999, background: on ? "rgba(81,102,230,0.12)" : T.bg1, color: on ? ACCENT : T.ink1, borderColor: on ? ACCENT : T.border2 }}>
                  {on && <Check size={12} />}{p}
                </button>
              );
            })}
          </div>
          <div className="flex items-center" style={{ gap: 6 }}>
            <input value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addExtra(); }} placeholder="Outro projeto (nome como está no Jira)" maxLength={60} style={{ ...st, flex: 1 }} />
            <button onClick={addExtra} style={btnStyle(T)}>Adicionar</button>
          </div>
          <Muted>{jiraProjects.length ? "O Atualizar deste projeto traz só as issues desses projetos do Jira." : "Nenhum marcado: traz todos os projetos, como o STLFLIX."}</Muted>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 11.5, fontWeight: 500, color: T.ink1 }}>Menus</span>
          <div className="flex flex-wrap" style={{ gap: 6 }}>
            {SIDEBAR_GROUPS.map((g) => {
              const on = modules.includes(g.id);
              return (
                <button key={g.id} onClick={() => toggleModule(g.id)} aria-pressed={on}
                  style={{ ...btnStyle(T), padding: "4px 10px", borderRadius: 999, background: on ? "rgba(81,102,230,0.12)" : T.bg1, color: on ? ACCENT : T.ink1, borderColor: on ? ACCENT : T.border2 }}>
                  {on && <Check size={12} />}{g.title || g.label}
                </button>
              );
            })}
          </div>
        </div>
        {!editing && <Muted>O projeto começa vazio. Depois de criar, clique em Atualizar para puxar os dados do Jira (só os projetos marcados).</Muted>}
      </div>
      {error && <p style={{ marginTop: 12, fontSize: 12, color: LATE_COLOR }}>{error}</p>}
      <div className="flex items-center justify-end" style={{ gap: 8, marginTop: 20 }}>
        <button onClick={onClose} style={btnStyle(T)}>Cancelar</button>
        <button onClick={save} disabled={busy} style={{ ...btnStyle(T, true), opacity: busy ? 0.6 : 1 }}>{busy ? "Salvando…" : editing ? "Salvar" : "Criar e abrir"}</button>
      </div>
    </SideDrawer>
  );
}

const SIDEBAR_KEY = "pp-sidebar-collapsed";
const SIDEBAR_GROUPS = [
  { id: "visao", title: null, label: "Visão geral", items: [["visao", "Visão geral", LayoutDashboard]] },
  { id: "estrategia", title: "Estratégia", items: [["okrs", "Objetivos e KRs", Target], ["okrgantt", "Gantt de OKRs", ChartGantt], ["oportunidades", "Oportunidades", Lightbulb]] },
  { id: "execucao", title: "Execução", items: [["epicos", "Épicos", Layers], ["roadmap", "Roadmap", Calendar], ["entregas", "Entregas", PackageCheck], ["backlog", "Backlog", Inbox]] },
  { id: "produto", title: "Produto", items: [["produtos", "Produtos e features", Package]] },
];

function AppShell() {
  const { T, theme, toggleTheme } = useTheme();
  const { syncFromJira, lastSync, syncStatus, syncError } = useData();
  const { user, role, logout, canWriteShared } = useAuth();
  const { current: currentWs } = useWorkspaces();
  const [picked, setPicked] = useState("visao");
  // Projeto com menus escolhidos (ex.: só Execução) esconde os outros grupos;
  // a tela aberta cai na primeira que sobrou.
  const groups = currentWs && currentWs.modules && currentWs.modules.length ? SIDEBAR_GROUPS.filter((g) => currentWs.modules.includes(g.id)) : SIDEBAR_GROUPS;
  const visibleKeys = groups.flatMap((g) => g.items.map(([key]) => key));
  const menu = visibleKeys.includes(picked) ? picked : visibleKeys[0];
  const setMenu = setPicked;
  // Menu recolhido = só os ícones. Preferência deste navegador.
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem(SIDEBAR_KEY) === "1"; } catch (e) { return false; } });
  const toggleSidebar = () => setCollapsed((c) => { try { localStorage.setItem(SIDEBAR_KEY, c ? "0" : "1"); } catch (e) {} return !c; });
  const sidebarWidth = collapsed ? 64 : 224;

  return (
    <div style={{ minHeight: "100vh", background: T.bg0, color: T.ink0, fontFamily: "'Inter Tight', sans-serif", display: "flex", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700&family=Inter+Tight:wght@400;500;600;700&display=swap');
        .pp-card:hover { background: ${T.bg2} !important; border-color: ${T.borderStrong} !important; }
        .pp-scroll::-webkit-scrollbar { height: 8px; }
        .pp-scroll::-webkit-scrollbar-thumb { background: ${T.border2}; border-radius: 999px; }
        .pp-spin { animation: pp-spin-anim 0.9s linear infinite; }
        @keyframes pp-spin-anim { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      <aside style={{ width: sidebarWidth, position: "fixed", top: 0, bottom: 0, left: 0, zIndex: 40, overflowY: "auto", overflowX: "hidden", borderRight: `1px solid ${T.border2}`, background: T.bg1, padding: collapsed ? "14px 10px" : "14px 12px", boxSizing: "border-box", transition: "width .15s ease" }}>
        <div style={{ display: "flex", flexDirection: collapsed ? "column" : "row", alignItems: "center", gap: 8, padding: "0 0 14px" }}>
          <WorkspaceSwitcher collapsed={collapsed} />
          <button
            onClick={toggleSidebar} title={collapsed ? "Mostrar menu" : "Esconder menu"} aria-label={collapsed ? "Mostrar menu" : "Esconder menu"}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, flexShrink: 0, borderRadius: 999, border: `1px solid ${T.border2}`, background: T.bg0, color: T.ink1, cursor: "pointer" }}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>
        {groups.map((group) => (
          <div key={group.title || "inicio"} style={{ marginBottom: collapsed ? 10 : 18 }}>
            {group.title && (collapsed
              ? <div style={{ height: 1, background: T.border2, margin: "0 6px 10px" }} />
              : <p style={{ fontSize: 12, fontWeight: 500, color: T.ink2, margin: "0 0 6px", padding: "0 8px" }}>{group.title}</p>)}
            {group.items.map(([key, label, Icon]) => {
              const active = menu === key;
              return (
                <button
                  key={key}
                  onClick={() => setMenu(key)}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? label : undefined} aria-label={label}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start", gap: 10, width: "100%", height: 36, padding: collapsed ? 0 : "0 10px", marginBottom: 2, whiteSpace: "nowrap",
                    borderRadius: 8, border: "none", cursor: "pointer", textAlign: "left",
                    background: active ? "rgba(81,102,230,0.12)" : "transparent",
                    color: active ? "#5166e6" : T.ink0, fontSize: 14, fontWeight: 500, fontFamily: "'Inter Tight', sans-serif",
                  }}
                >
                  <Icon size={16} style={{ flexShrink: 0 }} /> {!collapsed && label}
                </button>
              );
            })}
          </div>
        ))}
      </aside>

      <div style={{ flex: 1, minWidth: 0, marginLeft: sidebarWidth, display: "flex", flexDirection: "column", transition: "margin-left .15s ease" }}>
      <div style={{ borderBottom: `1px solid ${T.border1}`, padding: "0 20px", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 4, height: 46 }}>
        <div className="flex items-center" style={{ gap: 8 }}>
          {syncStatus === "error" && (
            <span style={{ fontSize: 11, color: "#e08585", fontFamily: "'Inter Tight', sans-serif" }} title={syncError || ""}>
              {syncError || "Falha ao atualizar"}
            </span>
          )}
          {lastSync && syncStatus !== "error" && (
            <span style={{ fontSize: 11, color: T.ink2, fontFamily: "'Inter Tight', sans-serif" }}>
              Atualizado {fmtSyncTime(lastSync)}
            </span>
          )}
          {/* Puxar os dados do Jira reescreve o board de todo mundo: só o super. */}
          {canWriteShared && (
            <button
              onClick={syncFromJira} disabled={syncStatus === "loading"} title="Atualizar dados do Jira"
              style={{ display: "flex", alignItems: "center", gap: 6, borderRadius: 8, padding: "6px 10px", border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink1, fontSize: 12, fontWeight: 500, cursor: syncStatus === "loading" ? "default" : "pointer", fontFamily: "'Inter Tight', sans-serif", opacity: syncStatus === "loading" ? 0.6 : 1 }}
            >
              <RefreshCw size={13} className={syncStatus === "loading" ? "pp-spin" : ""} />
              {syncStatus === "loading" ? "Atualizando…" : "Atualizar"}
            </button>
          )}
          <button
            onClick={toggleTheme}
            style={{ display: "flex", alignItems: "center", gap: 6, borderRadius: 8, padding: "6px 10px", border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink1, fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: "'Inter Tight', sans-serif" }}
          >
            {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
            {theme === "dark" ? "Modo claro" : "Modo escuro"}
          </button>
          <span
            title={user && user.email ? user.email : ""}
            style={{ display: "flex", alignItems: "center", gap: 6, borderRadius: 8, padding: "5px 9px", border: `1px solid ${T.border2}`, background: T.bg1, fontSize: 11.5, color: T.ink1, fontFamily: "'Inter Tight', sans-serif", maxWidth: 220 }}
          >
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: 999, background: T.bg2, color: T.ink0, fontSize: 9, fontWeight: 700, textTransform: "uppercase", flexShrink: 0 }}>
              {initials(user && (user.name || user.email))}
            </span>
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user && (user.name || user.email)}
            </span>
            <span style={{ color: T.ink2, flexShrink: 0 }}>· {ROLE_LABEL[role] || "—"}</span>
          </span>
          <button
            onClick={logout} title="Sair"
            style={{ display: "flex", alignItems: "center", gap: 6, borderRadius: 8, padding: "6px 10px", border: `1px solid ${T.border2}`, background: T.bg1, color: T.ink1, fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: "'Inter Tight', sans-serif" }}
          >
            <LogOut size={13} /> Sair
          </button>
        </div>
      </div>

      {menu === "visao" ? <DirectorScreen />
        : menu === "okrs" ? <OkrScreen />
        : menu === "okrgantt" ? <OkrGanttScreen />
        : menu === "oportunidades" ? <OpportunitiesScreen />
        : menu === "epicos" ? <EpicsScreen />
        : menu === "produtos" ? <ProductsScreen />
        : menu === "analises" ? <AnaliseScreen />
        : menu === "desenvolvedores" ? <DevelopersScreen />
        : menu === "entregas" ? <DeliveriesScreen />
        : menu === "backlog" ? <BacklogScreen />
        : <RoadmapScreen />}

      </div>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState("light");
  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  const value = useMemo(() => ({ theme, toggleTheme, ...TOKENS[theme], palette: TOKENS[theme] }), [theme]);
  return (
    <ThemeCtx.Provider value={value}>
      <AuthProvider>
        <AuthGate>
          <WorkspacesProvider>
          <DataProvider>
            <InitiativesProvider>
              <PlanningProvider>
                <AppShell />
              </PlanningProvider>
            </InitiativesProvider>
          </DataProvider>
          </WorkspacesProvider>
        </AuthGate>
      </AuthProvider>
    </ThemeCtx.Provider>
  );
}
