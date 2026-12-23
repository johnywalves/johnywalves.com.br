---
title: Python Web API with Flask, Restful and Token
description: A small Python server with a simple security layer
date: 2018-09-10 20:33:15 -0300
tags:
  - Flask
  - Web
  - API
---

Using a Web API to control access to and manipulation of an application's data lets you control the availability, security and format of that data
With a few Python packages to handle Requests/Responses, JSON, REST, JWT and Hash encryption, we can deliver that API quickly and easily

## Environment

Using a virtual environment makes it easier to manage the project's dependencies, more details at [Virtual Environment](../Virtual_Environment)

```bash
pip install pipenv
```

Start the virtual environment, where development will be isolated, to manage the dependencies
Inside the project folder where the source files will be created

```bash
pipenv shell
```

Inside _pipenv_, commands ignore the packages from the outside environment, so you need to install the ones you will use

```bash
pipenv install flask flask-restful flask-jwt-extended passlib
```

## Flask

The **Flask** package lets you listen on a port to serve a _Web_ application
Create a file named **app.py** with the content below, this name is one of Flask's defaults and using it is recommended

```python
import os
from flask import Flask

app = Flask(__name__)

@app.route('/')
def start():
    return 'Uma resposta flask'

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    app.run(host='0.0.0.0', port=port)
```

As you can see, it imports the **Flask** library, listens on port 5000 and returns the text 'Uma resposta flask' (Portuguese for "A flask response")
Now we can run the app with the command

```bash
flask run
```

Opening [http://localhost:5000/](http://localhost:5000/) in the browser will show the message "Uma resposta flask", proving the environment is fully working

## REST

In a simplified way, a REST API refers to a CRUD through HTTP requests, where server and client have complete communication without the need to store state

- **POST:** Insert one or several instances
- **GET:** Query instances
- **PUT:** Update the information of one or several instances
- **DELETE:** Delete an instance

Handling the HTTP requests

```python
from flask_restful import Resource, Api

api = Api(app)

class response(Resource):
    def post(self):
        return {'post':'Resposta de POST'}

    def get(self):
        return {'get':'Resposta de GET'}

    def put(self):
        return {'put':'Resposta de PUT'}

    def delete(self):
        return {'delete':'Resposta de DELETE'}

api.add_resource(response, '/response')
```

Restart the application and we can check the response from the new process

## Testing

To test it we can use [PostMan](https://www.getpostman.com/) or Python's **requests** package, which can be installed from PyPi with the command

```bash
pip install requests
```

Through the Python shell, running the _python_ command in the shell, we load the objects for each type of request

```python
from requests import put, get, post, delete
```

In the snippet below we make the requests with the full URL, using the _.json()_ function to force a JSON response

```python
post('http://localhost:5000/response').json()
# {'post':'Resposta de POST'}

put('http://localhost:5000/response').json()
# {'post':'Resposta de PUT'}

get('http://localhost:5000/response').json()
# {'get':'Resposta de GET'}

delete('http://localhost:5000/response').json()
# {'delete':'Resposta de DELETE'}
```

## JSON

An object notation designed for JavaScript, which thanks to its simplicity was widely adopted for storing and transporting structured, schemaless documents, for example an excerpt of a cake recipe

```javascript
{
    'name':'cake',
    'categories':[
        {'name':'sweet'},
        {'name':'wheat'}
    ],
    'steps':[
        {'ingredient':'sugar'},
        {'ingredient':'flour'}
    ]
}
```

Using Flask we can read the data in the JSON body and print it on the server

```python
from flask import request

class readJSON(Resource):
    def post(self):
        data = request.json

        print('Name: ' + data['name'])
        print('First Category: ' + data['categories'][0]['name'])

        print('Steps')
        for step in data['steps']:
            print('Ingredient: ' + step['ingredient'])

api.add_resource(readJSON, '/readjson')
```

Testing with the _requests_ library, making a post with the content passed through the _json_ parameter and watching the print on the server side

```python
post('http://localhost:5000/readjson', json={'name':'cake', 'categories':[{'name':'sweet'}, {'name':'wheat'}], 'steps':[{'ingredient':'sugar'}, {'ingredient':'flour'}]}).json()
# Print on the application side
# Name: cake
# First Category: sweet
# Steps
# Ingredient: sugar
# Ingredient: flour
```

## Token

By definition, a **token** is a symbol, mark or sign, a way of guaranteeing access to something when you show it
We can restrict access to some areas of the API by requiring a token, which can be granted only under certain conditions, for example with a username and password
In the snippet below we import the **flask_jwt_extended** package from **jwt_extended** and, with `@jwt_required`, restrict access to the POST method

```python
from flask_jwt_extended import jwt_required

class response(Resource):
    @jwt_required
    def post(self):
        return {'post':'Resposta de POST'}
```

As a result, when making the POST request without the token, the system blocks it with the internal error _Missing Authorization Header_ and returns _Internal Server Error_ to the client

```python
post('http://localhost:5000/v1.0/posts').json()
# {'message': 'Internal Server Error'}
```

To issue the token we use the secret key `<Chave Secreta JWT>` (JWT Secret Key), and each system must have its own
We can find out who made the request using the `get_jwt_identity()` command to read the user's identity, but first we need to generate the token with that identity through `create_access_token`

```python
from flask_jwt_extended import JWTManager, jwt_required, get_jwt_identity, create_access_token

app.config['JWT_SECRET_KEY'] = '<Chave Secreta JWT>'
jwt = JWTManager(app)

class token(Resource):
    def post(self):
        data = request.json

        if (('admin' == data['user']) & ('123' == data['pass'])):
            current_user = get_jwt_identity()
            access_token = create_access_token(identity = current_user)
            return {'token': access_token}
        else:
            return {}
```

With the snippet in place, we get the token with a POST, passing "user" and "pass" as "admin" and "123" respectively

```python
post('http://localhost:5000/token', json={'user':'admin', 'pass':'123'}).json()
# {'token': '<token gerado>'}
```

The API returns the token, a string of characters that must be sent in the header as Bearer authentication; using the requests package again we get access to the API's POST

```python
headers = {"Authorization":"Bearer <token gerado>"}
post('http://localhost:5000/v1.0/posts', headers=headers).json()
# {'post':'Resposta de POST'}
```

## Hash Encryption

In the previous snippet we used the user "admin" and password "123" as an example, but a good practice is to avoid plain text passwords, and a great way is to obscure the content with a hash function

```python
from passlib.hash import pbkdf2_sha256 as sha256
sha256.hash('123')
# <Sequência de caracteres Hash>
```

Change the user and password validation, replacing "<Sequência de caracteres Hash>" with the return value of the previous function

```python
if (('admin' == data['user']) & sha256.verify(data['pass'], '<Sequência de caracteres Hash>')):
```

Of course, this snippet works better with a database where you look up the username and the stored password hash

## Putting it all together

To make things easier, here is the complete code generated in the previous steps, which should go in _app.py_ to run with \'flask run\'
Don't forget to change `<Chave Secreta JWT>` to your own private key

```python
import os
from flask import Flask, request
from flask_restful import Resource, Api
from flask_jwt_extended import JWTManager, jwt_required, get_jwt_identity, create_access_token
from passlib.hash import pbkdf2_sha256 as sha256

app = Flask(__name__)
api = Api(app)

app.config['JWT_SECRET_KEY'] = '<Chave Secreta JWT>'
jwt = JWTManager(app)

@app.route('/')
def start():
    return 'Uma resposta do flask'

class response(Resource):
    @jwt_required
    def post(self):
        return {'post':'Resposta de POST'}

    @jwt_required
    def put(self):
        return {'put':'Resposta de PUT'}

    @jwt_required
    def get(self):
        return {'get':'Resposta de GET'}

    @jwt_required
    def delete(self):
        return {'delete':'Resposta de DELETE'}

class readJSON(Resource):
    def post(self):
        data = request.json

        print('Name: ' + data['name'])
        print('First Category: ' + data['categories'][0]['name'])

        print('steps')
        for step in data['steps']:
            print(step['ingredient'])

class token(Resource):
    def post(self):
        data = request.json

        if (('admin' == data['user']) & sha256.verify(data['pass'], '<Sequência de caracteres Hash>')):
            current_user = get_jwt_identity()
            access_token = create_access_token(identity = current_user)
            return {'token': access_token}
        else:
            return {}

api.add_resource(token, '/token')
api.add_resource(readJSON, '/readjson')
api.add_resource(response, '/response')

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    app.run(host='0.0.0.0', port=port)
```

### References

[Flask - Quickstart](http://flask.pocoo.org/docs/1.0/quickstart/)

[Flask - Configuration Handling](http://flask.pocoo.org/docs/1.0/config/)

[Flask-RESTful - Quickstart](https://flask-restful.readthedocs.io/en/latest/quickstart.html)

[JWT authorization in Flask](https://codeburst.io/jwt-authorization-in-flask-c63c1acf4eeb)
