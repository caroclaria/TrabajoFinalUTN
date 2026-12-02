package com.utn.tpfinal.entities;

import com.utn.tpfinal.enums.CategoriaPlato;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Entity
@Table(name = "plato")
@Getter
@Setter
@NoArgsConstructor
public class Plato {

    // Orden en que se muestran los platos de un menú: entrada, principal, postre.
    // Los platos sin categoría van al final.
    public static final Comparator<Plato> ORDEN_EN_MENU = Comparator.comparing(
            Plato::getCategoria, Comparator.nullsLast(Comparator.naturalOrder()));

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nombre", nullable = false, unique = true, length = 100)
    private String nombre;

    // Entrada, principal o postre: define el orden del plato dentro del menú
    @Enumerated(EnumType.STRING)
    @Column(name = "categoria", length = 20)
    private CategoriaPlato categoria;

    // Ingredientes del plato: se guardan en la tabla plato_ingrediente.
    // Es la base del motor de matching (RF05): se cruzan contra las preferencias del paciente.
    @ElementCollection
    @CollectionTable(name = "plato_ingrediente", joinColumns = @JoinColumn(name = "plato_id"))
    private List<IngredientePlato> ingredientes = new ArrayList<>();

    public Plato(String nombre, List<IngredientePlato> ingredientes) {
        this.nombre = nombre;
        this.ingredientes = ingredientes;
    }
}
