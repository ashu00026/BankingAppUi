import { Component, OnDestroy, OnInit } from '@angular/core';
import { User } from "src/app/model/user.model";
import { NgForm } from '@angular/forms';
import { LoginService } from 'src/app/services/login/login.service';
import { Router } from '@angular/router';
import { getCookie } from 'typescript-cookie';
import { HttpErrorResponse } from '@angular/common/http';


@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit, OnDestroy {
  authStatus: string = "";
  model = new User();

  readonly demoEmail = 'happy@example.com';
  readonly demoPassword = '12345';

  isLoading = false;
  showSlowHint = false;
  errorMessage = '';
  private slowHintTimer?: ReturnType<typeof setTimeout>;

  constructor(private loginService: LoginService, private router: Router) {

   }

  ngOnInit(): void {
    // Start waking the free-tier backend as soon as the login page opens.
    this.loginService.wakeUpServer();
  }

  ngOnDestroy(): void {
    clearTimeout(this.slowHintTimer);
  }

  useDemoAccount() {
    this.model.email = this.demoEmail;
    this.model.password = this.demoPassword;
    this.errorMessage = '';
  }

  validateUser(loginForm: NgForm) {
    if (this.isLoading) {
      return;
    }
    this.isLoading = true;
    this.errorMessage = '';
    this.showSlowHint = false;
    this.slowHintTimer = setTimeout(() => this.showSlowHint = true, 5000);

    this.loginService.validateLoginDetails(this.model).subscribe({
      next: responseData => {
        this.stopLoading();
        window.sessionStorage.setItem("Authorization",responseData.headers.get('Authorization')!);

        this.model = <any> responseData.body;
        let xsrf=getCookie('XSRF-TOKEN')!;
        window.sessionStorage.setItem("XSRF-TOKEN",xsrf);
        this.model.authStatus = 'AUTH';
        window.sessionStorage.setItem("userdetails",JSON.stringify(this.model));
        this.router.navigate(['dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        this.stopLoading();
        window.sessionStorage.removeItem("userdetails");
        if (err.status === 401) {
          this.errorMessage = 'Invalid email or password.';
        } else {
          // status 0 / 5xx: the free server is usually still starting up
          this.errorMessage = 'The server is still waking up. Please wait a few seconds and click Sign in again.';
        }
      }
    });
  }

  private stopLoading() {
    this.isLoading = false;
    this.showSlowHint = false;
    clearTimeout(this.slowHintTimer);
  }

}
