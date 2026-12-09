import {User, UserDocument} from "../model/user.model";
import {AbstractRepository} from "../../../lib/db/abstract.repository";
import {IUser} from "../interface/user.interface";
import {injectable} from "tsyringe";
@injectable()
export class UserRepository extends AbstractRepository<IUser> {

    constructor() {
        super(User);
    }

    async findByEmail(email: string): Promise<UserDocument | null> {
        return User.findOne({email: email});// doc & IUser
    }

}