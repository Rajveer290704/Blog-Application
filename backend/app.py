from flask import Flask, request
from flask_socketio import SocketIO, emit
from datetime import datetime

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'

# Initialize SocketIO with CORS enabled
socketio = SocketIO(app, cors_allowed_origins="*")

# Store connected clients
clients = set()

@app.route('/')
def index():
    return 'WebSocket Chat Server is running!'

@socketio.on('connect')
def handle_connect():
    client_id = request.sid
    clients.add(client_id)
    print(f'Client connected: {client_id}')
    emit('message', {
        'username': 'System',
        'text': 'You are now connected to the chat!',
        'timestamp': datetime.now().strftime('%H:%M:%S')
    }, room=client_id)

@socketio.on('disconnect')
def handle_disconnect():
    client_id = request.sid
    if client_id in clients:
        clients.remove(client_id)
    print(f'Client disconnected: {client_id}')

@socketio.on('message')
def handle_message(data):
    if not data or not data.get('text'):
        return
        
    message = {
        'username': data.get('username', 'Anonymous'),
        'text': data['text'],
        'timestamp': datetime.now().strftime('%H:%M:%S')
    }
    
    print(f'Broadcasting message: {message}')
    emit('message', message, broadcast=True, include_self=False)

if __name__ == '__main__':
    print('Starting WebSocket server on http://localhost:7000')
    socketio.run(app, host='0.0.0.0', port=7000, debug=True)
