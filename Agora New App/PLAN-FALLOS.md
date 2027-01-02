# Plan para los 354 fallos · ERP

Pedido del usuario (2 ene 2027): cuatro agentes y Claude, diez fallos cada uno por ronda, con arreglo, auditoría y prueba. Si aparece un fallo nuevo, se arregla antes de cualquier otro cambio. Al final, informe. Sale de la revisión de 2.50.27. Todo va en la versión de pruebas; `main` espera autorización.

## Cómo va cada ronda

1. **Arreglar.** Cada quien toma sus diez fallos, en su copia del proyecto y con su propia base de datos.
2. **Auditar.** Lee sus cambios buscando qué rompen; Claude lee los de todos al unirlos.
3. **Probar.** Cada fallo lleva una comprobación que fallaba antes y pasa después; luego corren las pruebas de lo afectado.
4. **Fallo nuevo.** Se anota como `N-…` y se arregla antes de seguir. La ronda no cierra con una prueba roja que no lo estuviera antes.
5. **Cierre.** Se unen los cinco, se corren las pruebas del conjunto y se guarda en la rama de trabajo.

Los archivos se reparten por zonas para que dos personas no toquen lo mismo. Los graves van en las dos primeras rondas.

## Reparto

| Quién | Fallos | Rondas |
|---|---|---|
| Claude · seguridad, usuarios, sesión, router, Inicio, Costos y Configuración | 69 | 7 |
| Agente 1 · Ventas, Cobros, Productos, Dashboard, Agencia y Ajustes | 65 | 7 |
| Agente 2 · Facturas, Datos fiscales, Libro, Contratos, Migración, Equipo y Publicidad | 74 | 8 |
| Agente 3 · Finanzas y operaciones, y Tasas | 70 | 7 |
| Agente 4 · Oportunidades, Bandeja, Contactos, Tareas, Agenda, Redes, Comunicación y Buzón | 76 | 8 |

## Lista

G = grave, M = medio, m = menor. La referencia es la del anexo técnico de la revisión.

### Ronda 1 (50)

- [ ] **1** · G · Usuarios y roles · Una Administración puede quedarse con el acceso de otra Administración
- [ ] **2** · G · Usuarios y roles · La matriz «Qué puede hacer cada rol» no hace nada
- [ ] **3** · G · Inicio · La campana de una persona queda a la vista de la siguiente que entra en el mismo equipo
- [ ] **4** · G · Router y conexiones · Un dueño ve cifras y clientes de otra subcuenta
- [ ] **5** · G · Costos · Los bolívares se cuentan como dólares en «Margen del mes»
- [ ] **6** · G · Costos · Guardar en Personalizar → Indicadores devuelve los costos a un total viejo
- [ ] **7** · G · Configuración mensual · Con reporte, casi nada de lo que se guarda se usa
- [ ] **8** · G · Gestión Comercial · «Meta del mes» lee bolívares como dólares
- [ ] **9** · M · Usuarios y roles · Vía antigua de permisos: borra todas las restricciones y se salta «no repartas lo que no tienes»
- [ ] **10** · M · Usuarios y roles · Los permisos «Editar» y «Eliminar» de Usuarios no sirven, y con «Invitar» se puede cambiar el rol y suspender
- [ ] **11** · G · Ventas · Una venta en bolívares o euros suma en Ganadas como dólares
- [ ] **12** · G · Ventas · Editar la venta de un vendedor desactivado la pasa a otra persona sin avisar
- [ ] **13** · G · Ventas · Cambiar la moneda convierte lo ya cobrado
- [ ] **14** · G · Cobros · Al cambiar de subcuenta, Cobros muestra los clientes y montos de la anterior
- [ ] **15** · G · Productos y servicios · La factura toma el precio del producto sin mirar su moneda
- [ ] **16** · G · Productos y servicios · «Facturar» un cobro pone IVA general a un producto exento
- [ ] **17** · G · Dashboard · Eficacia de ventas: elegir un embudo da siempre 0 y el tiempo de cierre nunca sale
- [ ] **18** · G · Dashboard · Guardar «Costos y números del mes» borra las metas de quienes no salen en la lista
- [ ] **19** · G · Dashboard · Ejecutivos reciben los costos de la empresa por concepto (sueldos incluidos) y las metas de todos
- [ ] **20** · G · Dashboard · «Ventas del mes y del año» suma bolívares, dólares y euros como si fueran dólares
- [ ] **21** · G · Facturas · La casilla del IGTF no cobra nada
- [ ] **22** · G · Datos fiscales · Un porcentaje con punto se guarda multiplicado por diez
- [ ] **23** · G · Libro de ventas · Se puede descargar el libro de un mes con el nombre de otro
- [ ] **24** · G · Libro de ventas · Al cambiar de subcuenta se ve el libro de la anterior mientras carga
- [ ] **25** · G · Contratos · Con más de 100 convenios, los nuevos no aparecen
- [ ] **26** · G · Migración de datos · Actualizar una venta por Excel borra sus otros campos propios
- [ ] **27** · G · Equipo · «Ganadas en la cuenta» siempre es del mes en curso
- [ ] **28** · G · Equipo · Cualquier rol lee y agrega filas a mano de Equipo
- [ ] **29** · G · Embudo y publicidad · Los costos de la tabla de campañas salen en céntimos, sin moneda
- [ ] **30** · M · Facturas · Cantidad «1.500» se factura como 1,5
- [ ] **31** · G · Gastos · «1,500.00» se guarda como US$ 1,50, sin aviso
- [ ] **32** · G · Caja · «Meses que aguanta la caja» infla el resultado
- [ ] **33** · G · Comisiones · Quien recibe «Ver» en Comisiones ve lo que gana todo el equipo
- [ ] **34** · G · Comisiones · Una venta en bolívares suma su base como si fueran dólares
- [ ] **35** · G · Cuentas por pagar · Una deuda en bolívares se ve y se paga solo en dólares, a la tasa vieja
- [ ] **36** · G · Inversión · El retorno no cuenta los ingresos anteriores al primer egreso
- [ ] **37** · G · Inversionistas · Un aporte en bienes marcado «Se le devuelve» se suma dos veces
- [ ] **38** · G · Matriz · Agregar un concepto puede borrar los de otra persona, y sus gastos salen de la Matriz
- [ ] **39** · G · Utilidades y socios · Cambiar la participación reescribe el reparto de los meses ya pagados
- [ ] **40** · G · Utilidades y socios · Se puede pagar a un socio más de lo que le toca, sin aviso, y el exceso no se ve
- [ ] **41** · G · Oportunidades · El resumen de 8 etapas cuenta como leads de este mes a todas las oportunidades abiertas
- [ ] **42** · G · Oportunidades · Abrir Ganadas (o una tarjeta que las lea) borra el embudo, la etapa y el contacto de cada venta ganada en la copia de Ágora
- [ ] **43** · G · Oportunidades · Una venta ganada la última noche del mes puede sumar en dos meses
- [ ] **44** · G · Bandeja · A quien solo ve lo suyo le faltan conversaciones al bajar la lista
- [ ] **45** · G · Agenda · Las flechas de semana saltan varias semanas
- [ ] **46** · M · Oportunidades · Entre las 20:00 y la medianoche del último día, las ganadas se leen con el mes siguiente
- [ ] **47** · M · Oportunidades · El filtro sigue aplicado aunque la pantalla diga «Todos»
- [ ] **48** · M · Oportunidades · La primera vista del tablero puede mostrar menos oportunidades de las que hay en el embudo
- [ ] **49** · M · Oportunidades · Con las 8 etapas encendidas, desde la ficha no se puede pasar a «Llamada agendada»
- [ ] **50** · M · Oportunidades · Si la cuenta está en pausa al enviar el aviso de «No asistió», el mensaje no sale y no se vuelve a intentar

### Ronda 2 (50)

- [ ] **51** · M · Usuarios y roles · Quien puede invitar crea una cuenta con más permisos que los suyos
- [ ] **52** · M · Usuarios y roles · Una Administración con Usuarios en «solo ver» sigue creando y cambiando personas por las rutas antiguas
- [ ] **53** · M · Usuarios y roles · Suspender o cambiar el rol desde Agencia no toca los permisos en la cuenta
- [ ] **54** · M · Usuarios y roles · Al mover a alguien de subcuenta, su enlace queda ocupado sin salida
- [ ] **55** · M · Usuarios y roles · Al bajar el rol se conservan los permisos añadidos, sin decirlo
- [ ] **56** · M · Usuarios y roles · Un Superadmin puede cambiar el correo de otro Superadmin o desactivarlo, aunque lleve subcuentas ajenas
- [ ] **57** · M · Entrada y sesión · El botón oficial de Google no hace nada
- [ ] **58** · M · Entrada y sesión · «Cerrar sesión» puede dejar la sesión abierta sin decirlo
- [ ] **59** · M · Entrada y sesión · En un teléfono compartido, la biometría de la primera persona deja de servir y no la deja reactivar
- [ ] **60** · M · Entrada y sesión · Al vencer la sesión se pierde lo escrito
- [ ] **61** · M · Ventas · Cambiar la cantidad no cambia el monto
- [ ] **62** · M · Ventas · «Cobros por recibir» suma solo los primeros 60
- [ ] **63** · M · Ventas · Desde las 8 p.m. de Venezuela el servidor cree que ya es mañana
- [ ] **64** · M · Ventas · Al editar la venta, sus tareas quedan con lo viejo
- [ ] **65** · M · Ventas · Marcar un cobro pagado no cierra su tarea en la cuenta
- [ ] **66** · M · Ventas · Campos propios: se pierden al editar y no se ven si vinieron de Excel
- [ ] **67** · M · Ventas · Cambiar el vendedor al editar no llega a la cuenta
- [ ] **68** · M · Ventas · El ejecutivo puede abrir «Editar venta» y al final se le rechaza
- [ ] **69** · M · Cobros · Lo marcado en Ventas sale todavía como atrasado en Cobros
- [ ] **70** · M · Cobros · «Avance de cobro» suma bolívares y dólares
- [ ] **71** · M · Facturas · El ejecutivo factura, pero no puede corregir, borrar, enviar ni poner el control
- [ ] **72** · M · Facturas · Desde Cobros, el documento abre sin acciones
- [ ] **73** · M · Facturas · Quien ve solo lo suyo recibe los datos de los clientes de los demás
- [ ] **74** · M · Facturas · Pasar de factura fiscal a simple deja el IVA puesto
- [ ] **75** · M · Facturas · «Sin vencimiento» imprime que vence hoy
- [ ] **76** · M · Facturas · La nota de crédito puede devolver IVA que nunca se cobró
- [ ] **77** · M · Facturas · Dos notas o dos emisiones a la vez pueden saltarse los topes
- [ ] **78** · M · Facturas · Un borrador hecho después de las 8 p.m. del último día cae en el mes siguiente
- [ ] **79** · M · Facturas · La factura del cliente se ve cortada en el teléfono
- [ ] **80** · M · Datos fiscales · Cambiar la serie deja los rangos inservibles y la pantalla no lo dice
- [ ] **81** · M · Gastos · Al cambiar de moneda se conserva la tasa de la anterior
- [ ] **82** · M · Gastos · Finanzas no se actualiza hasta recargar la página
- [ ] **83** · M · Gastos · «Gasto total del mes» no cuenta las comisiones, pero su presupuesto sí
- [ ] **84** · M · Gastos · Ordenar por Monto y el Excel fallan cuando hay gastos en otra moneda
- [ ] **85** · M · Gastos · Pagar después una deuda en bolívares no pide la tasa del día
- [ ] **86** · M · Caja · Cambiar de moneda conserva la tasa de la moneda anterior
- [ ] **87** · M · Caja · Un ingreso con fecha futura se acepta como «cobrado»
- [ ] **88** · M · Caja · Lo anterior a «Desde el mes» desaparece y no se puede corregir
- [ ] **89** · M · Caja · Un ingreso anulado no se puede consultar
- [ ] **90** · M · Caja · El recibo dice que pagó la empresa cuando pagó un socio o inversionista
- [ ] **91** · M · Bandeja · Al llegar un mensaje, la lista se corta y salta
- [ ] **92** · M · Bandeja · Si la cuenta pide esperar, la lista termina en silencio y los filtros no se aplican
- [ ] **93** · M · Bandeja · Plantilla que puede salir dos veces
- [ ] **94** · M · Bandeja · Al enviar con la cuenta saturada se muestra que hay límite
- [ ] **95** · M · Bandeja · Dar permiso de Responder a alguien de Consulta no sirve
- [ ] **96** · M · Agenda · Quien edita una reunión a la que estaba invitado se queda fuera
- [ ] **97** · M · Contactos · Un contacto reasignado sigue hasta 48 h en la lista de quien lo creó
- [ ] **98** · M · Contactos · Administración y supervisión solo ven 50 contactos y no hay «Ver más»
- [ ] **99** · M · Contactos · Con Contactos apagado para una persona, el servidor igual entrega la ficha
- [ ] **100** · M · Tareas · Tras reasignar una conversación, el nuevo ejecutivo no puede poner recordatorio

### Ronda 3 (50)

- [ ] **101** · M · Inicio · «Resumen del día» conserva las tarjetas de la persona o subcuenta anterior
- [ ] **102** · M · Inicio · El correo de acceso cambia sin comprobar que existe ni que es de la persona, y la pantalla dice lo contrario
- [ ] **103** · M · Inicio · El dueño toca un aviso de una subcuenta y se abre otra
- [ ] **104** · M · Inicio · Los avisos de mensajes y leads no miran si la persona puede abrir ese módulo
- [ ] **105** · M · Router y conexiones · Cobros muestra una cifra vieja hasta 30 s tras cobrar
- [ ] **106** · M · Router y conexiones · Tareas se editan sin permiso
- [ ] **107** · M · Router y conexiones · La ficha del contacto se guarda sin permiso de Contactos
- [ ] **108** · M · Router y conexiones · Rutas viejas de usuarios saltan el permiso
- [ ] **109** · M · Router y conexiones · Costos del mes ignora los permisos
- [ ] **110** · M · Router y conexiones · «Atrás» con una ventana abierta cambia la pantalla y deja la ventana encima
- [ ] **111** · M · Cobros · En el teléfono, dos monedas en una tarjeta se cortan y se montan sobre la de al lado
- [ ] **112** · M · Cobros · Una mensualidad sin fin que empieza el 31 termina cobrando el 28
- [ ] **113** · M · Cobros · «Descargar» quita la moneda
- [ ] **114** · M · Cobros · «Cobros por recibir» da un total recortado
- [ ] **115** · M · Cobros · Con más de 3.000 ventas, las más viejas dejan de contar sin aviso
- [ ] **116** · M · Cobros · Desde las 8 p.m. de Venezuela, el servidor ya cuenta el día siguiente
- [ ] **117** · M · Productos y servicios · Los permisos Crear, Editar y Eliminar del módulo no hacen lo que dicen
- [ ] **118** · M · Productos y servicios · Tras el aviso «El catálogo cambió», guardar otra vez borra en silencio el cambio de la otra persona
- [ ] **119** · M · Productos y servicios · «Traer del Catálogo» se queda trabado tras un primer fallo
- [ ] **120** · M · Productos y servicios · Existencia sin bloqueo cuando dos guardan a la vez
- [ ] **121** · M · Datos fiscales · Se pierde lo escrito al usar otro botón de la pantalla
- [ ] **122** · M · Datos fiscales · Dice «Lista para facturar fiscalmente» sin números de control
- [ ] **123** · M · Datos fiscales · Las notas de facturas viejas salen con el IVA nuevo
- [ ] **124** · M · Libro de ventas · Dar «Libro de ventas» sin «Facturas» no sirve
- [ ] **125** · M · Libro de ventas · La primera vez muestra un error mientras carga
- [ ] **126** · M · Libro de ventas · Apagar «Descargar» no tiene efecto
- [ ] **127** · M · Libro de ventas · Una factura anulada no se distingue en pantalla
- [ ] **128** · M · Contratos · La copia «firmada» del correo puede salir SIN firma
- [ ] **129** · M · Contratos · Enlace vencido: la ficha dice «El enlace está activo»
- [ ] **130** · M · Contratos · Dos personas a la vez: se pisan los cambios y se anula un enlace sin avisar
- [ ] **131** · M · Comisiones · Al cambiar de persona o de tipo queda el cálculo anterior
- [ ] **132** · M · Comisiones · «Ya se pagó» no pregunta cuándo
- [ ] **133** · M · Comisiones · No hay cálculo desde las ventas
- [ ] **134** · M · Comisiones · Un formulario abierto antes del pago lo borra al guardar
- [ ] **135** · M · Cuentas por pagar · Marcar «Ya está pagado» desde Editar propone la fecha del registro, no la de hoy
- [ ] **136** · M · Cuentas por pagar · No hay abonos a proveedores ni a comisiones
- [ ] **137** · M · Inversión · «Meses para recuperarla» divide entre tres aunque haya menos meses
- [ ] **138** · M · Inversionistas · Al cambiar de subcuenta se ven los inversionistas de la anterior hasta que llega la respuesta
- [ ] **139** · M · Inversionistas · Quitar «Inversionistas» a una persona no le quita los datos
- [ ] **140** · M · Matriz · El presupuesto sin guardar pasa a otra subcuenta
- [ ] **141** · M · Tareas · El nombre del contacto lleva a otro módulo
- [ ] **142** · M · Tareas · «Quitar filtros» no quita el responsable
- [ ] **143** · M · Tareas · La lista queda vieja
- [ ] **144** · M · Tareas · El responsable elegido no llega a la cuenta
- [ ] **145** · M · Tareas · Desde las 8 p.m. de Venezuela, «hoy» es mañana en el servidor
- [ ] **146** · M · Tareas · Marcar un cobro pagado no completa su tarea en la cuenta
- [ ] **147** · M · Tareas · El indicador «Tareas vencidas» se queda corto con más de 100 tareas
- [ ] **148** · M · Redes y anuncios · «Ver más» repite publicaciones ya mostradas
- [ ] **149** · M · Redes y anuncios · Con cuentas que solo responden a «todas», la pestaña sale vacía o corta
- [ ] **150** · M · Redes y anuncios · Pestaña vacía normal con aviso falso

### Ronda 4 (50)

- [ ] **151** · M · Router y conexiones · En ordenador, «atrás» con un chat abierto deja la dirección y la pantalla distintas
- [ ] **152** · M · Router y conexiones · Las cifras de widgets saltan el permiso de Ventas
- [ ] **153** · M · Router y conexiones · Las filas agregadas a mano se leen y crean sin permiso del módulo
- [ ] **154** · M · Costos · Dos personas editando a la vez se pisan sin aviso
- [ ] **155** · M · Costos · El permiso «Costos → Editar» por persona no hace nada
- [ ] **156** · M · Costos · Si falla la lectura, dice que no hay costos
- [ ] **157** · M · Configuración mensual · Sin reporte, el monto se guarda mal en silencio
- [ ] **158** · M · Configuración mensual · «Configuración → Editar» por persona no surte efecto con reporte
- [ ] **159** · M · Gestión Comercial · Un umbral vacío deja «null %» y la alerta siempre en rojo
- [ ] **160** · M · Seguridad general · El tiempo de respuesta al entrar deja ver qué correos existen
- [ ] **161** · M · Dashboard · Cambiar rápido de periodo deja en pantalla el mes anterior
- [ ] **162** · M · Dashboard · La comparación «frente a ayer» se guarda con las cifras de quien miró de último
- [ ] **163** · M · Dashboard · La memoria de los widgets está anulada por un comentario
- [ ] **164** · M · Dashboard · Las plantillas pierden los widgets hechos con datos
- [ ] **165** · M · Dashboard · Los indicadores quedan con cifras de otra selección
- [ ] **166** · M · Dashboard · Columnas e indicadores que nunca tienen valor
- [ ] **167** · M · Dashboard · Renombrar una fórmula rompe las que la usan, sin aviso; borrar una variable tampoco comprueba uso
- [ ] **168** · M · Dashboard · Los widgets de datos agrupan en hora universal
- [ ] **169** · M · Agencia · Un Superadmin puede cambiar el correo de otro Superadmin o desactivarlo
- [ ] **170** · M · Agencia · Cambiar solo el nombre de un Superadmin le cierra la sesión
- [ ] **171** · M · Contratos · ASOCIM: el PDF borra las letras de la cédula o pasaporte
- [ ] **172** · M · Migración de datos · Si la carga se corta, el informe no dice qué filas faltaron
- [ ] **173** · M · Migración de datos · Productos con «Solo crear nuevos»: la simulación dice una cosa y la carga hace otra
- [ ] **174** · M · Migración de datos · «$1,500» se guarda como 1,50 sin aviso
- [ ] **175** · M · Migración de datos · Una venta importada entre las 8 p.m. y la medianoche con fecha de hoy nace cobrada
- [ ] **176** · M · Equipo · Reporte sin hojas CV: se acepta y luego Equipo no abre
- [ ] **177** · M · Equipo · Lo no asignado cuenta como persona
- [ ] **178** · M · Equipo · «Doble clic en una fila para ver sus ventas» no abre nada
- [ ] **179** · M · Equipo · Las tarjetas elegidas se arrastran a otra subcuenta
- [ ] **180** · M · Equipo · Un fallo de lectura parece un mes sin ventas
- [ ] **181** · M · Matriz · «Diferencia» compara el año completo previsto con lo que va del año
- [ ] **182** · M · Pausas · Una pausa futura sin fecha de fin no aparece en ningún mes
- [ ] **183** · M · Pausas · «Reanudar hoy» dice que salió bien aunque falle
- [ ] **184** · M · Rentabilidad · La tarjeta «Ingresos del mes» dice «Todo lo cobrado», pero no incluye los cobros de Cobros ni las ventas
- [ ] **185** · M · Utilidades y socios · La depreciación baja la utilidad dos veces y además resta efectivo
- [ ] **186** · M · Utilidades y socios · Al cambiar de socio en «Pagar utilidad» queda el monto del anterior
- [ ] **187** · M · Tasas del día · Una tasa mal separada se guarda recortada y sin aviso
- [ ] **188** · M · Tasas del día · La barra sigue con la tasa vieja tras guardar o traer
- [ ] **189** · M · Tasas del día · Dice «Tasa guardada.» aunque la escrita no se use
- [ ] **190** · M · Tasas del día · USDT puede quedar fija todo el día aunque la pantalla promete «Llegan solas cada hora»
- [ ] **191** · M · Redes y anuncios · Al cambiar rápido de pestaña o de mes queda el dato equivocado
- [ ] **192** · M · Redes y anuncios · Al cambiar de subcuenta se ven datos de la anterior y queda su filtro
- [ ] **193** · M · Redes y anuncios · Si «Ver más» falla, desaparece toda la lista
- [ ] **194** · M · Redes y anuncios · «No hubo campañas» cuando Meta en realidad falló
- [ ] **195** · M · Redes y anuncios · El bloque de campañas mira el rol, no el permiso de «Embudo y publicidad»
- [ ] **196** · M · Comunicación interna · Lo eliminado en un canal sigue en la campana
- [ ] **197** · M · Comunicación interna · Eliminar un mensaje puede anular el aviso de otro
- [ ] **198** · M · Comunicación interna · Quien no tiene el módulo recibe los mensajes en la campana
- [ ] **199** · M · Buzón · Alternar Recibidos y Enviados se vuelve más lento en cada clic
- [ ] **200** · M · Buzón · El comunicado llega a quien tiene el Buzón apagado

### Ronda 5 (50)

- [ ] **201** · M · Seguridad general · Los fallos de otra persona bloquean la entrada con clave
- [ ] **202** · M · Seguridad general · La clave actual se puede probar sin tope
- [ ] **203** · M · Seguridad general · La política del navegador admite código incrustado
- [ ] **204** · M · Seguridad general · El segundo paso se apaga si falla el correo y no es obligatorio para dueños
- [ ] **205** · m · Usuarios y roles · Remitente, Usuario y Visor pasan a Ejecutivo al guardar sin elegir
- [ ] **206** · m · Usuarios y roles · Con más de 100 personas, las tarjetas cuentan solo la página visible y no hay «Página anterior»
- [ ] **207** · m · Usuarios y roles · El menú de uno mismo ofrece Cambiar nombre, rol, permisos y Suspender, y todo da error
- [ ] **208** · m · Usuarios y roles · Alguien que solo ve lo suyo, con Usuarios → Editar, se enlaza a sí mismo con otra persona de la cuenta y pasa a ver sus chats
- [ ] **209** · m · Entrada y sesión · Mensaje técnico
- [ ] **210** · m · Inicio · Al recargar dentro de una subcuenta, la campana del dueño dice «Al día» unos 20 s
- [ ] **211** · M · Agencia · Un Superadmin puede cambiar el plan y la fecha de corte
- [ ] **212** · M · Agencia · Editar datos o tipo de cuenta puede reactivar una subcuenta suspendida
- [ ] **213** · M · Ajustes y «Tú» · Quien tiene Ajustes en «solo ver» puede reemplazar el reporte del mes
- [ ] **214** · m · Ventas · Plan sin fin: el día de cobro se corre
- [ ] **215** · m · Ventas · Cuotas desiguales cuando la división es exacta
- [ ] **216** · m · Ventas · «Frecuencia» aparece en Venta única
- [ ] **217** · m · Ventas · StreamingNet: marcar y desmarcar «equipo no instalado» deja la venta sin serial, MAC ni IP
- [ ] **218** · m · Ventas · Venta única pagada: el aviso pide algo imposible
- [ ] **219** · m · Ventas · No se puede abrir la edición si la oportunidad se borró en la cuenta o la cuenta no responde
- [ ] **220** · m · Cobros · «Todo al día» falso al filtrar
- [ ] **221** · M · Embudo y publicidad · Si la segunda fuente niega el permiso, se esconden las campañas que ya llegaron
- [ ] **222** · M · Embudo y publicidad · Un fallo de Meta se muestra como «No hubo campañas con actividad»
- [ ] **223** · M · Embudo y publicidad · Dar el módulo a un ejecutivo o consulta no sirve y la explicación es falsa
- [ ] **224** · M · Embudo y publicidad · Al cambiar de mes rápido se quedan las cifras del mes anterior
- [ ] **225** · M · Embudo y publicidad · El mes de la barra no mueve las campañas en vivo
- [ ] **226** · M · Embudo y publicidad · «La inversión en publicidad se ajusta en Configuración mensual» no se cumple aquí
- [ ] **227** · m · Facturas · Tope de 500
- [ ] **228** · m · Facturas · Numeración de la simple
- [ ] **229** · m · Facturas · Dos tasas BCV distintas en la misma factura
- [ ] **230** · m · Facturas · Fecha de anulación
- [ ] **231** · M · Tasas del día · La factura puede llevar dos tasas BCV
- [ ] **232** · m · Gastos · «Ver» un adjunto lo abre y además lo descarga
- [ ] **233** · m · Gastos · Botones escondidos a quien sí tiene el permiso
- [ ] **234** · m · Gastos · El recibo dice «Pagado por» la empresa aunque lo pagó un inversionista o socio
- [ ] **235** · m · Gastos · Fecha del adjunto un día adelantada desde las 8 p.m
- [ ] **236** · m · Gastos · «Anular» sin «Editar» no sirve
- [ ] **237** · m · Caja · «Ver» adjunto abre la pestaña y además descarga el archivo
- [ ] **238** · m · Caja · Restos de decimales
- [ ] **239** · m · Caja · Tras adjuntar y cerrar con Escape, el clip no muestra el número
- [ ] **240** · m · Comisiones · Una persona con todo anulado no se puede quitar
- [ ] **241** · M · Aprobaciones · Alternar pestañas se vuelve más lento en cada clic
- [ ] **242** · M · Auditoría y Con convenio · Auditoría: al cambiar de mes en otro módulo, conserva los movimientos del mes anterior bajo el título del nuevo; el archivo exportado sale con el nombre del mes nuevo
- [ ] **243** · M · Auditoría y Con convenio · Auditoría: «Exportar» descarga solo los movimientos cargados (100 de entrada), sin avisar que faltan
- [ ] **244** · M · Auditoría y Con convenio · Con convenio: agrupa por correo; dos estudiantes con el mismo correo (el del representante) salen como una sola persona, con el nombre del último
- [ ] **245** · m · Oportunidades · Un rechazo ya resuelto se repite hasta cerrar la pestaña
- [ ] **246** · m · Oportunidades · Quitar la equivalencia de una etapa deja la marca vieja en sus oportunidades
- [ ] **247** · m · Oportunidades · Quien solo ve lo suyo puede pedir los totales de toda la subcuenta por etapa
- [ ] **248** · m · Oportunidades · Dos personas editando embudos a la vez: gana la última sin aviso
- [ ] **249** · m · Bandeja · «Solo las mías» nunca aparece
- [ ] **250** · m · Bandeja · Seguimiento de la plantilla

### Ronda 6 (50)

- [ ] **251** · m · Inicio · Lo leído en otro equipo sigue marcado como nuevo
- [ ] **252** · m · Inicio · Correo repetido en Tú: mensaje confuso
- [ ] **253** · m · Router y conexiones · Recargar /agencia/funciones activa la última subcuenta
- [ ] **254** · m · Router y conexiones · Texto técnico en pantalla
- [ ] **255** · m · Router y conexiones · La tarjeta «Leads de hoy» deja puesto el filtro «hoy»
- [ ] **256** · m · Router y conexiones · Deslizar para actualizar no refresca Cobros ni Finanzas
- [ ] **257** · m · Router y conexiones · La memoria de cifras dentro de una petición no funciona
- [ ] **258** · m · Costos · Al quitar todos los conceptos quedan restos
- [ ] **259** · m · Costos · Con reporte, textos fijos de un archivo concreto
- [ ] **260** · m · Costos · Una fila con monto inválido y sin concepto se descarta en silencio
- [ ] **261** · m · Cobros · Con más de 500 facturas, un cobro ya facturado vuelve a ofrecer «Facturar»
- [ ] **262** · m · Productos y servicios · «Número fuera de rango.» sin decir cuál
- [ ] **263** · m · Productos y servicios · Se crean dos productos con el mismo nombre sin aviso
- [ ] **264** · m · Productos y servicios · «Recurrente al mes» siempre en US$
- [ ] **265** · m · Dashboard · Con un ejecutivo elegido, los widgets siguen mostrando al equipo bajo el rótulo «Cifras de X»
- [ ] **266** · m · Dashboard · Metas y costos de más de 99.999.999 se guardan pero no se muestran con la cuenta conectada
- [ ] **267** · m · Dashboard · Fórmulas que engañan
- [ ] **268** · m · Agencia · «Vencida» desde las 8 p.m. del día de corte
- [ ] **269** · m · Agencia · El formulario de datos no admite todo lo que admite el servidor
- [ ] **270** · m · Agencia · Pasar por «pendiente» salta la reanudación
- [ ] **271** · m · Facturas · Página pública
- [ ] **272** · m · Facturas · Ventanas
- [ ] **273** · m · Facturas · RIF sin guiones
- [ ] **274** · m · Facturas · Notas y anulación sin comprobar alcance
- [ ] **275** · m · Datos fiscales · «Anular» promete lo que no hace
- [ ] **276** · m · Datos fiscales · El resultado de «Verificar» pasa de una subcuenta a otra
- [ ] **277** · m · Datos fiscales · Edición a la vez
- [ ] **278** · m · Datos fiscales · Si falla la lectura de rangos, dice «Sin rangos registrados»
- [ ] **279** · m · Libro de ventas · La protección contra fórmulas se salta con «-» y un dígito
- [ ] **280** · m · Contratos · ASOCIM: «Firmado electrónicamente por…» se sale de su cuadro
- [ ] **281** · m · Comisiones · «Comisiones sobre ingresos» engaña en dos casos
- [ ] **282** · m · Comisiones · Quitar «Ver» en Comisiones no quita los datos
- [ ] **283** · m · Cuentas por pagar · No deja pagar por adelantado
- [ ] **284** · m · Cuentas por pagar · En el teléfono las cifras de seis dígitos se salen de su casilla
- [ ] **285** · m · Cuentas por pagar · «Adjuntos» sale a quien no puede abrirlos
- [ ] **286** · m · Inversión · «Todo lo invertido hasta este mes» excluye lo anterior a «Desde el mes» de Caja, pero la tabla de abajo sí lo lista y suma
- [ ] **287** · m · Inversionistas · Un inversionista cuyo único movimiento está anulado no se puede eliminar y el mensaje no ayuda
- [ ] **288** · m · Inversionistas · El motivo de un recibo anulado no se ve en este módulo
- [ ] **289** · m · Inversionistas · Textos
- [ ] **290** · m · Matriz · Un concepto propio no se puede renombrar ni quitar
- [ ] **291** · m · Bandeja · Foto HEIC: se promete enviarla y no sale
- [ ] **292** · m · Agenda · Supervisión puede cambiar por la API una reunión que no puede ver
- [ ] **293** · m · Agenda · Se invita a quien no tiene la Agenda
- [ ] **294** · m · Agenda · A quien se quita de una reunión no se le avisa
- [ ] **295** · m · Agenda · Administración puede invitar a quien organiza, que aparece como invitado «Sin responder» (con «Todo el equipo» entra siempre)
- [ ] **296** · m · Agenda · Una reunión no puede pasar de medianoche; al abrir «Nueva reunión» entre las 10 y las 11 p.m. propone 11:00 a 12:00 y no deja guardar
- [ ] **297** · m · Contactos · Buscar «D'Angelo» manda «DAngelo»
- [ ] **298** · m · Contactos · Quitar una etiqueta y volver a escribirla con otras mayúsculas la borra
- [ ] **299** · m · Contactos · «¿Venta ganada?» se ve en la ficha sin permiso de editar oportunidades
- [ ] **300** · m · Contactos · «Entraron hoy» usa UTC en algunas zonas

### Ronda 7 (44)

- [ ] **301** · m · Configuración mensual · Al guardar un umbral, la meta del reporte queda fija como propia
- [ ] **302** · m · Seguridad general · Entrada con Google sin nonce
- [ ] **303** · m · Seguridad general · Sin lista de sesiones abiertas ni aviso de equipo nuevo o cambio de correo y clave
- [ ] **304** · m · Seguridad general · El código de 6 dígitos se puede probar varias veces a la vez
- [ ] **305** · m · Seguridad general · La suscripción de avisos acepta cualquier dirección
- [ ] **306** · m · Seguridad general · El token de firma viaja en la dirección de la API
- [ ] **307** · m · Seguridad general · Cookies sin prefijo __Host-
- [ ] **308** · m · Seguridad general · La auditoría general no tiene cadena de huellas
- [ ] **309** · m · Seguridad general · Claves sin comparar con listas filtradas ni rehash
- [ ] **310** · m · Agencia · La Actividad de Agencia queda corta
- [ ] **311** · m · Agencia · Textos que no corresponden
- [ ] **312** · m · Ajustes y «Tú» · La identidad del espacio no se ve en Ajustes
- [ ] **313** · m · Ajustes y «Tú» · «Requiere administración» en el estado
- [ ] **314** · m · Ajustes y «Tú» · La misma cuenta se puede guardar en dos subcuentas
- [ ] **315** · m · Contratos · «Editar cálculo» no deja elegir los viernes
- [ ] **316** · m · Contratos · El correo puede dar un día de más de vencimiento
- [ ] **317** · m · Contratos · Textos que no corresponden
- [ ] **318** · m · Contratos · Al reabrir el enlace ya firmado se pide «un enlace nuevo»
- [ ] **319** · m · Contratos · La lista descarga el contenido completo de cada convenio
- [ ] **320** · m · Migración de datos · La simulación no ve repetidos dentro del mismo archivo
- [ ] **321** · m · Migración de datos · Un lote puede fallar entero
- [ ] **322** · m · Migración de datos · Formatos corrientes rechazados
- [ ] **323** · m · Migración de datos · Con un título encima de los encabezados no se puede cargar
- [ ] **324** · m · Migración de datos · Pantalla del resultado
- [ ] **325** · m · Pausas · El pie de «Días» no es la suma de la columna
- [ ] **326** · m · Pausas · «Ingreso perdido» suma días que no han pasado si la pausa tiene fecha de fin
- [ ] **327** · m · Pausas · El mismo cliente con dos pausas a la vez cuenta como dos «Clientes en pausa»
- [ ] **328** · m · Plan de acción · El plazo no sigue a la fecha
- [ ] **329** · m · Rentabilidad · Un resultado de cero por decimales puede decir «−US$ 0,00» y «Pérdida»
- [ ] **330** · m · Utilidades y socios · Un socio con recibos anulados no se puede borrar, y el mensaje sugiere que sí
- [ ] **331** · m · Utilidades y socios · El recibo de utilidad no deja adjuntar el comprobante desde este módulo, y el motivo de un recibo anulado no se ve
- [ ] **332** · m · Tasas del día · El historial solo muestra BCV dólar
- [ ] **333** · m · Tasas del día · La auditoría no apunta el valor
- [ ] **334** · m · Tasas del día · «Traer tasas» se muestra con el permiso de otro módulo
- [ ] **335** · m · Contactos · Ejecutivo con alcance «Todo el equipo»: crea un contacto y no lo ve
- [ ] **336** · m · Contactos · El permiso «Descargar» de Contactos no hace nada con la cuenta conectada
- [ ] **337** · m · Tareas · Quien solo consulta ve «Editar» y «Reabrir»
- [ ] **338** · m · Tareas · Una dueña asigna sin querer a la primera persona de la lista
- [ ] **339** · m · Tareas · «Hechas
- [ ] **340** · m · Tareas · Quitar la fecha de un recordatorio en Tareas no la quita en el chat
- [ ] **341** · m · Redes y anuncios · El mes elegido en Costos se arrastra a Redes sin verse en el selector
- [ ] **342** · m · Redes y anuncios · El permiso «Descargar» de Redes no hace nada
- [ ] **343** · m · Redes y anuncios · Nombre técnico en avisos
- [ ] **344** · m · Redes y anuncios · El «Alcance» total suma el de cada campaña

### Ronda 8 (10)

- [ ] **345** · m · Equipo · Las celdas de la mezcla no muestran el nombre del programa
- [ ] **346** · m · Equipo · «Leads de hoy» dice 0 cuando la cuenta no lo informó
- [ ] **347** · m · Embudo y publicidad · Códigos técnicos a la vista
- [ ] **348** · m · Embudo y publicidad · Si falla la lectura de los widgets, se repite sin parar
- [ ] **349** · m · Comunicación interna · «Entrar como» muestra el último mensaje de cada directo sin dejar bitácora
- [ ] **350** · m · Comunicación interna · Se pierde lo que se está escribiendo
- [ ] **351** · m · Buzón · Si falla al retirar, el botón se queda en «Retirando…»
- [ ] **352** · m · Buzón · Lo retirado sigue legible en la campana (título y 140 caracteres, como leído), aunque la pantalla dice «Deja de verse para todo el equipo»
- [ ] **353** · m · Buzón · El número del megáfono no coincide con el Buzón
- [ ] **354** · m · Aprobaciones · Un descuento de 0,004 % se guarda como 0 %

## Fallos nuevos encontrados al arreglar

(ninguno todavía)
