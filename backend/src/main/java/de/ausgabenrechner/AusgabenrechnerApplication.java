package de.ausgabenrechner;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AusgabenrechnerApplication {

    public static void main(String[] args) {
        SpringApplication.run(AusgabenrechnerApplication.class, args);
    }
}
