import { Component, OnInit } from '@angular/core';
import {Client} from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { NgIf, NgForOf } from '@angular/common';
import { Mensaje } from './models/mensaje';
import { FormsModule } from '@angular/forms';  // ← Agrega esta línea
import { CommonModule } from '@angular/common';  // ← Importa CommonModule

@Component({
  selector: 'chat',
  standalone: true,
  imports: [NgIf, NgForOf, FormsModule,CommonModule ],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.css'
})
export class ChatComponent implements OnInit{

  private client!: Client;
  conectado: boolean = false;
  mensaje: Mensaje= new Mensaje();
  mensajes: Mensaje[] = [];
  escribiendo!: string;

  constructor(){

  }

  ngOnInit(): void {
    this.client= new Client();
    this.client.webSocketFactory= () => {
      return new SockJS("http://localhost:8080/chat-websocket");      
    }

    this.client.onConnect = (frame) => {
      console.log('Conectados: '+ this.client.connected + ' : ' + frame);
      this.conectado = true;

      this.client.subscribe('/chat/mensaje', e => {
        let mensaje: Mensaje = JSON.parse(e.body) as Mensaje;
        mensaje.fecha = new Date(mensaje.fecha);

        if (!this.mensaje.color && mensaje.tipo=="NUEVO_USUARIO" && this.mensaje.username == mensaje.username) {
          this.mensaje.color = mensaje.color;
        }

        this.mensajes.push(mensaje);
        console.log(mensaje);
      });


      this.client.subscribe('/chat/escribiendo', e => {
        this.escribiendo = e.body;
        setTimeout(() =>this.escribiendo='', 3000)
      });

      this.mensaje.tipo = 'NUEVO_USUARIO';
      this.client.publish({destination: '/app/mensaje', body: JSON.stringify(this.mensaje)});
    }

    this.client.onDisconnect = (frame) => {
      console.log('Desconectados: '+ !this.client.connected+' : '+ frame);
      this.conectado = false;
    }

    
  }

  conectar():void{
    this.client.activate();
  }

  desconectar(): void{
    this.client.deactivate();
  }

  enviarMensaje(): void{
    this.mensaje.tipo = 'MENSAJE';
    this.client.publish({destination: '/app/mensaje', body: JSON.stringify(this.mensaje)});
    this.mensaje.texto= '';
    
  }

  escribiendoEvento():void{
    this.client.publish({destination: '/app/escribiendo', body: JSON.stringify(this.mensaje.username)});
  }
}
