document.addEventListener('DOMContentLoaded', () => {
    let tipoAtual = 'entrada';
    let transacoes = JSON.parse(localStorage.getItem('controleFinanceiro')) || [];
    let meta = JSON.parse(localStorage.getItem('metaEconomia')) || { valor: 0 };
    let senha = localStorage.getItem('senhaApp') || '1234';
    let grafico, graficoCategorias;

    // Elementos Gerais
    const form = document.getElementById('formTransacao');
    const listaEl = document.getElementById('listaTransacoes');
    const saldoEl = document.getElementById('saldoTotal');
    const totalGanhoEl = document.getElementById('totalGanho');
    const totalGastoEl = document.getElementById('totalGasto');
    const resumoDiaEl = document.getElementById('resumoDia');
    const resumoSemanaEl = document.getElementById('resumoSemana');
    const resumoMesEl = document.getElementById('resumoMes');
    const ganhoPorHoraEl = document.getElementById('ganhoPorHora');
    const botoesTipo = document.querySelectorAll('.btn-tipo');

    // Meta
    const formMeta = document.getElementById('formMeta');
    const cardMetaEl = document.getElementById('cardMeta');
    const metaValorEl = document.getElementById('metaValor');
    const valorEconomizadoEl = document.getElementById('valorEconomizado');
    const valorFaltaEl = document.getElementById('valorFalta');
    const barraProgressoEl = document.getElementById('barraProgresso');
    const textoProgressoEl = document.getElementById('textoProgresso');

    // Busca e Filtros
    const buscaTextoEl = document.getElementById('buscaTexto');
    const filtroTipoEl = document.getElementById('filtroTipo');
    const filtroCategoriaEl = document.getElementById('filtroCategoria');

    // Modais
    const modalEditar = document.getElementById('modalEditar');
    const formEditar = document.getElementById('formEditar');
    const modalConfig = document.getElementById('modalConfig');
    const formConfig = document.getElementById('formConfig');

    // Senha
    window.verificarSenha = () => {
        const senhaDigitada = document.getElementById('senhaAcesso').value;
        if (senhaDigitada === senha) {
            document.getElementById('telaSenha').style.display = 'none';
            document.getElementById('appPrincipal').style.display = 'block';
            verificarTransacoesRecorrentes();
            atualizarTela();
        } else {
            alert('Senha incorreta!');
        }
    };

    // Alternar tipo
    botoesTipo.forEach(btn => {
        btn.addEventListener('click', () => {
            botoesTipo.forEach(b => b.classList.remove('ativo'));
            btn.classList.add('ativo');
            tipoAtual = btn.dataset.tipo;
        });
    });

    // Adicionar transação
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const descricao = document.getElementById('descricao').value.trim();
        const valor = parseFloat(document.getElementById('valor').value);
        const categoria = document.getElementById('categoria').value;
        const recorrente = document.getElementById('recorrente').checked;

        const novaTransacao = {
            id: Date.now(),
            descricao,
            valor,
            tipo: tipoAtual,
            categoria,
            recorrente,
            data: new Date().toISOString()
        };

        transacoes.push(novaTransacao);
        salvarDados();
        atualizarTela();
        form.reset();
    });

    // Editar transação
    window.abrirEditar = (id) => {
        const transacao = transacoes.find(t => t.id === id);
        if (!transacao) return;

        document.getElementById('idEditar').value = transacao.id;
        document.getElementById('descricaoEditar').value = transacao.descricao;
        document.getElementById('valorEditar').value = transacao.valor;
        document.getElementById('categoriaEditar').value = transacao.categoria;

        modalEditar.style.display = 'block';
    };

    formEditar.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = parseInt(document.getElementById('idEditar').value);
        const index = transacoes.findIndex(t => t.id === id);
        
        if (index !== -1) {
            transacoes[index].descricao = document.getElementById('descricaoEditar').value.trim();
            transacoes[index].valor = parseFloat(document.getElementById('valorEditar').value);
            transacoes[index].categoria = document.getElementById('categoriaEditar').value;
            
            salvarDados();
            atualizarTela();
            fecharModal();
        }
    });

    window.fecharModal = () => modalEditar.style.display = 'none';

    // Excluir
    window.excluirTransacao = (id) => {
        if (confirm('Tem certeza que deseja excluir esta transação?')) {
            transacoes = transacoes.filter(t => t.id !== id);
            salvarDados();
            atualizarTela();
        }
    };

    // Transações Recorrentes
    function verificarTransacoesRecorrentes() {
        const hoje = new Date();
        const mesAtual = hoje.getMonth();
        const anoAtual = hoje.getFullYear();

        const jaAdicionadas = JSON.parse(localStorage.getItem('recorrentesAdicionadas')) || [];

        transacoes.forEach(t => {
            if (t.recorrente && !jaAdicionadas.includes(`${t.id}-${mesAtual}-${anoAtual}`)) {
                const novaRecorrente = {
                    ...t,
                    id: Date.now(),
                    data: new Date(anoAtual, mesAtual, 5).toISOString()
                };
                transacoes.push(novaRecorrente);
                jaAdicionadas.push(`${t.id}-${mesAtual}-${anoAtual}`);
            }
        });

        localStorage.setItem('recorrentesAdicionadas', JSON.stringify(jaAdicionadas));
        salvarDados();
    }

    // Busca e Filtros
    buscaTextoEl.addEventListener('input', () => atualizarListaFiltrada());
    filtroTipoEl.addEventListener('change', () => atualizarListaFiltrada());
    filtroCategoriaEl.addEventListener('change', () => atualizarListaFiltrada());

    function atualizarListaFiltrada() {
        const textoBusca = buscaTextoEl.value.toLowerCase();
        const tipoFiltro = filtroTipoEl.value;
        const categoriaFiltro = filtroCategoriaEl.value;

        let filtradas = transacoes.filter(t => {
            const matchTexto = t.descricao.toLowerCase().includes(textoBusca);
            const matchTipo = tipoFiltro === 'todos' || t.tipo === tipoFiltro;
            const matchCategoria = categoriaFiltro === 'todas' || t.categoria === categoriaFiltro;
            return matchTexto && matchTipo && matchCategoria;
        });

        mostrarLista(filtradas);
    }

    // Configurações
    window.abrirConfiguracoes = () => modalConfig.style.display = 'block';
    window.fecharModalConfig = () => modalConfig.style.display = 'none';

    formConfig.addEventListener('submit', (e) => {
        e.preventDefault();
        const novaSenha = document.getElementById('novaSenha').value.trim();
        if (novaSenha) {
            senha = novaSenha;
            localStorage.setItem('senhaApp', senha);
            alert('Senha alterada com sucesso!');
            fecharModalConfig();
        }
    });

    // Dicas de Economia
    function gerarDicas() {
        const gastosMes = calcularTotais().totalGasto;
        const gastosAlimentacao = calcularPorCategoriaMes('alimentacao');
        const gastosLazer = calcularPorCategoriaMes('lazer');

        let dica = '';
        if (gastosAlimentacao > gastosMes * 0.4) {
            dica = "💡 Você está gastando muito com alimentação! Que tal fazer uma lista de compras e evitar compras por impulso?";
        } else if (gastosLazer > gastosMes * 0.25) {
            dica = "💡 Os gastos com lazer estão altos esse mês! Tente alternar atividades gratuitas para equilibrar o orçamento.";
        } else {
            dica = "💡 Ótimo trabalho! Continue controlando seus gastos para alcançar suas metas mais rápido.";
        }

        document.getElementById('textoDica').textContent = dica;
        document.getElementById('secaoDicas').style.display = 'block';
    }

    // Salvar
    function salvarDados() {
        localStorage.setItem('controleFinanceiro', JSON.stringify(transacoes));
    }

    // Funções de cálculo
    function calcularTotais() {
        let totalGanho = 0, totalGasto = 0;
        transacoes.forEach(t => {
            if (t.tipo === 'entrada') totalGanho += t.valor;
            else totalGasto += t.valor;
        });
        return { totalGanho, totalGasto, saldo: totalGanho - totalGasto };
    }

    function calcularPorPeriodo(dias) {
        const dataLimite = new Date();
        dataLimite.setDate(dataLimite.getDate() - dias);
        let total = 0;
        transacoes.forEach(t => {
            const dataTrans = new Date(t.data);
            if (dataTrans >= dataLimite) {
                total += t.tipo === 'entrada' ? t.valor : -t.valor;
            }
        });
        return total;
    }

    function calcularPorCategoriaMes(categoria) {
        const dataLimite = new Date();
        dataLimite.setDate(dataLimite.getDate() - 30);
        let total = 0;
        transacoes.forEach(t => {
            const dataTrans = new Date(t.data);
            if (t.categoria === categoria && dataTrans >= dataLimite && t.tipo === 'saida') {
                total += t.valor;
            }
        });
        return total;
    }

    function calcularGanhoPorHora() {
        const totalMes = calcularPorPeriodo(30);
        if (totalMes <= 0) return 0;
        const horasPorDia = 8;
        const diasPorMes = 22;
        return totalMes / (horasPorDia * diasPorMes);
    }

    function formatarValor(valor) {
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    // Gráficos
    function criarGraficos() {
        const { totalGanho, totalGasto } = calcularTotais();
        const ctx1 = document.getElementById('graficoResumo').getContext('2d');
        const ctx2 = document.getElementById('graficoCategorias').getContext('2d');

        if (grafico) grafico.destroy();
        grafico = new Chart(ctx1, {
            type: 'doughnut',
            data: {
                labels: ['Ganhos', 'Gastos'],
                datasets: [{
                    data: [totalGanho, totalGasto],
                    backgroundColor: ['#10b981', '#ef4444'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'bottom', labels: { color: '#fff' } }, title: { display: true, text: 'Ganhos vs Gastos', color: '#fff' } }
            }
        });

        const categorias = ['Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Saúde', 'Educação', 'Outros'];
        const valores = [
            calcularPorCategoriaMes('alimentacao'),
            calcularPorCategoriaMes('transporte'),
            calcularPorCategoriaMes('moradia'),
            calcularPorCategoriaMes('lazer'),
            calcularPorCategoriaMes('saude'),
            calcularPorCategoriaMes('educacao'),
            calcularPorCategoriaMes('outros')
        ];

        if (graficoCategorias) graficoCategorias.destroy();
        graficoCategorias = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: categorias,
                datasets: [{
                    label: 'Gastos por Categoria (Últimos 30 dias)',
                    data: valores,
                    backgroundColor: ['#ef4444', '#f97316', '#eab308', '#84cc16', '#06b6d4', '#8b5cf6', '#64748b'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: { ticks: { color: '#fff' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                    x: { ticks: { color: '#fff' }, grid: { display: false } }
                },
                plugins: { legend: { labels: { color: '#fff' } } }
            }
        });
    }

    // Meta
    formMeta.addEventListener('submit', (e) => {
        e.preventDefault();
        const valorMeta = parseFloat(document.getElementById('valorMeta').value) || 0;
        meta.valor = valorMeta;
        localStorage.setItem('metaEconomia', JSON.stringify(meta));
        atualizarMeta();
        document.getElementById('valorMeta').value = '';
    });

    function atualizarMeta() {
        if (meta.valor <= 0) {
            cardMetaEl.style.display = 'none';
            return;
        }

        cardMetaEl.style.display = 'block';
        const saldoMes = calcularPorPeriodo(30);
        const economizado = saldoMes > 0 ? saldoMes : 0;
        const falta = meta.valor - economizado;
        const porcentagem = Math.min(Math.round((economizado / meta.valor) * 100), 100);

        metaValorEl.textContent = formatarValor(meta.valor);
        valorEconomizadoEl.textContent = formatarValor(economizado);
        valorFaltaEl.textContent = formatarValor(falta > 0 ? falta : 0);
        barraProgressoEl.style.width = `${porcentagem}%`;
        textoProgressoEl.textContent = porcentagem >= 100 ? '🎉 Meta atingida! Parabéns!' : `${porcentagem}% da meta atingida`;
    }

    function mostrarLista(lista = transacoes) {
        if (lista.length === 0) {
            listaEl.innerHTML = '<div class="lista-vazia">Nenhuma transação encontrada.</div>';
            return;
        }

        listaEl.innerHTML = '';
        [...lista].reverse().forEach(t => {
            const dataFormatada = new Date(t.data).toLocaleDateString('pt-BR');
            const item = document.createElement('div');
            item.className = 'item-transacao';
            item.innerHTML = `
                <div class="info-transacao">
                    <div class="descricao">${t.descricao} ${t.recorrente ? '🔁' : ''}</div>
                    <div class="detalhes">${t.categoria} • ${dataFormatada}</div>
                </div>
                <div class="valor-transacao ${t.tipo}">
                    ${t.tipo === 'entrada' ? '+' : '-'} ${formatarValor(t.valor)}
                </div>
                <div class="acoes-transacao">
                    <button class="btn-editar" onclick="abrirEditar(${t.id})">✏️</button>
                    <button class="btn-excluir" onclick="excluirTransacao(${t.id})">🗑️</button>
                </div>
            `;
            listaEl.appendChild(item);
        });
    }

    // Atualizar tudo
    function atualizarTela() {
        const { totalGanho, totalGasto, saldo } = calcularTotais();
        
        saldoEl.textContent = formatarValor(saldo);
        totalGanhoEl.textContent = formatarValor(totalGanho);
        totalGastoEl.textContent = formatarValor(totalGasto);
        
        resumoDiaEl.textContent = formatarValor(calcularPorPeriodo(1));
        resumoSemanaEl.textContent = formatarValor(calcularPorPeriodo(7));
        resumoMesEl.textContent = formatarValor(calcularPorPeriodo(30));
        ganhoPorHoraEl.textContent = formatarValor(calcularGanhoPorHora());

        atualizarMeta();
        gerarDicas();
        mostrarLista();
        criarGraficos();
    }
});
