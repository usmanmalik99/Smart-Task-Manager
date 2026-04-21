package com.usman.taskservice.config;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class InternalFeignConfig {
    @Bean
    RequestInterceptor internalKeyInterceptor(@Value("${app.internal.api-key}") String internalApiKey) {
        return template -> template.header("X-INTERNAL-API-KEY", internalApiKey);
    }
}
