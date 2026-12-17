"""Treino local, contexto novo sem login."""
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    b=api.chromium.launch(args=['--no-sandbox'])
    p=b.new_page(viewport={'width':320,'height':840})
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto('http://127.0.0.1:8765/static/estudo.html#casosIntegrais')
    summary=p.get_by_text('Escritório Virtual de Avaliações',exact=False).first
    summary.click()
    office=summary.locator('..')
    for i in range(10):
        office.locator('select').select_option(str(i))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),i
        for j in range(18):
            office.locator('textarea').fill(f'Exercício {i} etapa {j}')
            if j<17:
                office.get_by_text('Registrar e avançar').click()
        assert 'Revisor ·' in office.inner_text()
    p.reload()
    summary.click()
    assert office.locator('textarea').input_value()=='Exercício 9 etapa 17'
    p.select_option('#casoIntegral','0')
    p.get_by_text('Abrir esta base no Avalia').first.click()
    p.wait_for_selector('#voltarAcademia')
    assert p.evaluate('IE.P.treinoAcademia && IE.P.amostras.length>0')
    p.click('#voltarAcademia')
    p.wait_for_selector('#casoIntegral')
    assert p.input_value('#casoIntegral')=='0'
    assert not errors,errors
    print('10 × 18 e retorno OK')
    b.close()
