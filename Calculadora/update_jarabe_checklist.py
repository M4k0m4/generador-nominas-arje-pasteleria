import re

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# 1. Add CSS for checklists
css_to_add = """
        .ing-checkbox-label {
            display: flex;
            align-items: center;
            gap: 1rem;
            width: 100%;
            cursor: pointer;
            padding: 0.5rem;
            border-radius: var(--radius-sm);
            transition: var(--transition);
        }
        .ing-checkbox-label:hover {
            background: rgba(107, 33, 168, 0.05);
        }
        .ing-chk {
            width: 20px;
            height: 20px;
            accent-color: var(--primary);
            cursor: pointer;
        }
        .ing-chk:checked + .ing-content {
            opacity: 0.5;
            text-decoration: line-through;
        }
        .ing-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex: 1;
            transition: var(--transition);
        }
"""
html = html.replace('</style>', css_to_add + '\n    </style>')

# 2. Update addToCart defaults for Tres Leches
html = html.replace("cartItem.cantidades = { pan: 1, jarabe: 1 };", "cartItem.cantidades = { pan: 1, jarabe: 1, incluirJarabe: true };")

# 3. Update renderCart() logic for Tres Leches
old_tres_leches_inputs = """        if (item.categoria.nombre === 'Tres Leches') {
            inputsHTML = `
                <div class="input-row"><label>Kilos de Pan:</label>
                <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="pan" value="${item.cantidades.pan}"></div>
                <div class="input-row"><label>Recetas de Jarabe:</label>
                <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="jarabe" value="${item.cantidades.jarabe}"></div>
            `;
        } else if"""

new_tres_leches_inputs = """        if (item.categoria.nombre === 'Tres Leches') {
            inputsHTML = `
                <div class="input-row"><label>Kilos de Pan:</label>
                <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="pan" value="${item.cantidades.pan}"></div>
            `;
            extraHTML = `
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px dashed var(--border-color);">
                    <div class="toggle-group" style="padding: 0; background: none; margin-bottom: 0.5rem;">
                        <label class="switch">
                            <input type="checkbox" class="cart-cb-jarabe" data-id="${item.id}" ${item.cantidades.incluirJarabe ? 'checked' : ''}>
                            <span class="slider round"></span>
                        </label>
                        <span>Incluir Jarabe</span>
                    </div>
                    <div class="jarabe-container ${item.cantidades.incluirJarabe ? '' : 'hidden'}">
                        <div class="input-row"><label>Recetas de Jarabe:</label>
                        <input type="number" step="0.1" class="cart-inp" data-id="${item.id}" data-field="jarabe" value="${item.cantidades.jarabe}"></div>
                    </div>
                </div>
            `;
        } else if"""
html = html.replace(old_tres_leches_inputs, new_tres_leches_inputs)

# Bind the toggle
old_bind_cheesecake = "if (item.categoria.nombre === 'Cheesecake') {"
new_bind_cheesecake = """        if (item.categoria.nombre === 'Tres Leches') {
            const cbJarabe = div.querySelector('.cart-cb-jarabe');
            if(cbJarabe) {
                cbJarabe.addEventListener('change', (e) => {
                    const cartItem = uiState.cart.find(c => c.id === item.id);
                    cartItem.cantidades.incluirJarabe = e.target.checked;
                    renderCart();
                });
            }
        }

        if (item.categoria.nombre === 'Cheesecake') {"""
html = html.replace(old_bind_cheesecake, new_bind_cheesecake)

# 4. Update generarProduccion() logic for Tres Leches
old_gen_tres_leches = """        if (cat.nombre === 'Tres Leches') {
            resumenHtml += `<li>${headerTitle}: ${item.cantidades.pan}kg Pan, ${item.cantidades.jarabe} recetas Jarabe</li>`;
            postreDiv.innerHTML = `<h3>${headerTitle}</h3>`;
            
            const recetaJarabe = appData.recetas.find(r => r.receta_padre_id === rec.id && r.subtipo === 'jarabe');
            const ingsPan = ingDB.filter(i => i.receta_id === rec.id);
            const ingsJarabe = recetaJarabe ? ingDB.filter(i => i.receta_id === recetaJarabe.id) : [];

            const batidorasActivas = appData.batidoras.filter(b => b.activo);
            const dist = distribuirBatidoras(item.cantidades.pan, batidorasActivas);
            
            if (dist.sugerencia && dist.sugerencia.length > 1) {
                let parts = dist.sugerencia.map(b => `${b.kilos}kg en ${b.batidora.nombre}`);
                postreDiv.innerHTML += `<div class="sugerencia-card"><h4>Distribución de Batidoras (Pan):</h4><p>${parts.join(' | ')}</p></div>`;
                
                dist.sugerencia.forEach((b, i) => {
                    const calcPan = escalar(ingsPan, b.kilos, modoHuevo);
                    postreDiv.appendChild(createAccordion(`Pan - Batidora ${i+1} (${b.kilos}kg - ${b.batidora.nombre})`, calcPan, true));
                });
            } else {
                const calcPan = escalar(ingsPan, item.cantidades.pan, modoHuevo);
                postreDiv.appendChild(createAccordion(`Pan (Total: ${item.cantidades.pan}kg)`, calcPan, true));
            }

            const calcJarabe = escalar(ingsJarabe, item.cantidades.jarabe, modoHuevo);
            postreDiv.appendChild(createAccordion(`Jarabe (${item.cantidades.jarabe} recetas)`, calcJarabe, true));
            
        }"""

new_gen_tres_leches = """        if (cat.nombre === 'Tres Leches') {
            let descStr = `${item.cantidades.pan}kg Pan`;
            if (item.cantidades.incluirJarabe) {
                descStr += `, ${item.cantidades.jarabe} recetas Jarabe`;
            }
            resumenHtml += `<li>${headerTitle}: ${descStr}</li>`;
            postreDiv.innerHTML = `<h3>${headerTitle}</h3>`;
            
            const recetaJarabe = appData.recetas.find(r => r.receta_padre_id === rec.id && r.subtipo === 'jarabe');
            const ingsPan = ingDB.filter(i => i.receta_id === rec.id);
            const ingsJarabe = recetaJarabe ? ingDB.filter(i => i.receta_id === recetaJarabe.id) : [];

            const batidorasActivas = appData.batidoras.filter(b => b.activo);
            const dist = distribuirBatidoras(item.cantidades.pan, batidorasActivas);
            
            if (dist.sugerencia && dist.sugerencia.length > 1) {
                let parts = dist.sugerencia.map(b => `${b.kilos}kg en ${b.batidora.nombre}`);
                postreDiv.innerHTML += `<div class="sugerencia-card"><h4>Distribución de Batidoras (Pan):</h4><p>${parts.join(' | ')}</p></div>`;
                
                dist.sugerencia.forEach((b, i) => {
                    const calcPan = escalar(ingsPan, b.kilos, modoHuevo);
                    postreDiv.appendChild(createAccordion(`Pan - Batidora ${i+1} (${b.kilos}kg - ${b.batidora.nombre})`, calcPan, true));
                });
            } else {
                const calcPan = escalar(ingsPan, item.cantidades.pan, modoHuevo);
                postreDiv.appendChild(createAccordion(`Pan (Total: ${item.cantidades.pan}kg)`, calcPan, true));
            }

            if (item.cantidades.incluirJarabe) {
                const calcJarabe = escalar(ingsJarabe, item.cantidades.jarabe, modoHuevo);
                postreDiv.appendChild(createAccordion(`Jarabe (${item.cantidades.jarabe} recetas)`, calcJarabe, true));
            }
            
        }"""
html = html.replace(old_gen_tres_leches, new_gen_tres_leches)


# 5. Add checklist to accordion rows
old_ingrediente_row = """            row.innerHTML = `
                <div>
                    <span class="ing-name">${ing.nombre}</span>
                    ${notaHtml}
                </div>
                <span class="ing-qty">${ing.cantidad} ${ing.unidad}</span>
            `;"""
new_ingrediente_row = """            row.innerHTML = `
                <label class="ing-checkbox-label">
                    <input type="checkbox" class="ing-chk">
                    <div class="ing-content">
                        <div>
                            <span class="ing-name">${ing.nombre}</span>
                            ${notaHtml}
                        </div>
                        <span class="ing-qty">${ing.cantidad} ${ing.unidad}</span>
                    </div>
                </label>
            `;"""
html = html.replace(old_ingrediente_row, new_ingrediente_row)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)
