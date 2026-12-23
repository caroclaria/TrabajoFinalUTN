package com.utn.tpfinal.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

// Reloj de la aplicación con la hora de Argentina. El servidor (Render) corre en UTC: sin esto,
// a partir de las 21 h el "hoy" del servidor ya sería el día siguiente y las planillas enviadas
// a la noche quedarían registradas con la fecha equivocada.
// En las pruebas se reemplaza por un reloj fijo.
@Configuration
public class RelojConfig {

    public static final ZoneId ZONA = ZoneId.of("America/Argentina/Buenos_Aires");

    @Bean
    public Clock reloj() {
        return Clock.system(ZONA);
    }
}
